// ============================================================
// Stitchera — data access layer
// Single place the UI calls for data. Uses Supabase when
// configured; otherwise resolves from local seed data so the
// app is fully clickable before any keys are wired up.
//
// Writes are best-effort: local state (see state/AppContext.tsx)
// is always the source of truth for the UI, so a failed/offline
// Supabase write is logged and swallowed rather than blocking the
// user's flow. Run supabase/002_write_policies.sql before writes
// will succeed — schema.sql alone only grants reads.
// ============================================================

import { supabase, hasSupabase } from './supabase';
import { CATEGORIES, SERVICES, TAILORS, REVIEWS, DELIVERY_PARTNERS } from './seed';
import type { ServiceCategory, Service, Tailor, Review, DeliveryPartner, Profile, Order, PlatformStats } from './types';

async function fromSupabaseOrSeed<T>(
  table: string,
  seed: T[],
  select = '*',
): Promise<T[]> {
  if (!hasSupabase || !supabase) return seed;
  try {
    const { data, error } = await supabase.from(table).select(select);
    if (error || !data || data.length === 0) {
      // Silent fallback keeps the demo alive if a table is empty/missing.
      if (error) console.warn(`[api] ${table}: ${error.message} — using seed data`);
      return seed;
    }
    return data as T[];
  } catch (err) {
    // Network failure, CORS, DNS, etc. — fall back rather than crash the page.
    console.warn(`[api] ${table}: ${String(err)} — using seed data`);
    return seed;
  }
}

async function write(label: string, fn: () => PromiseLike<{ error: { message: string } | null }>): Promise<void> {
  if (!hasSupabase || !supabase) return;
  try {
    const { error } = await fn();
    if (error) console.warn(`[api] ${label}: ${error.message}`);
  } catch (err) {
    console.warn(`[api] ${label}: ${String(err)}`);
  }
}

function orderToRow(order: Order) {
  return {
    id: order.id,
    customer_id: order.customerId === 'guest' ? null : order.customerId,
    tailor_id: order.tailorId,
    service_name: order.serviceName,
    service_charge: order.quote.serviceCharge,
    handling_charge: order.quote.handling,
    surge_charge: order.quote.surge,
    delivery_charge: order.quote.delivery,
    distance_km: order.quote.distanceKm,
    total: order.quote.total,
    advance_pct: order.quote.advancePct,
    advance_due: order.quote.advanceDue,
    payment_method: order.paymentMethod,
    status: order.status,
    stage: order.stage,
    measurements: order.measurements ?? null,
    measurements_at_pickup: order.measurementsAtPickup ?? false,
    fabric_type: order.fabricType ?? null,
    quantity: order.quantity ?? null,
    notes: order.notes ?? null,
    address_line: order.addressLine ?? null,
    pickup_date: order.pickupDate ?? null,
    pickup_slot: order.pickupSlot ?? null,
    issue: order.issue ?? null,
    reviewed: order.reviewed,
    created_at: order.created_at,
  };
}

export const api = {
  getCategories: (): Promise<ServiceCategory[]> =>
    fromSupabaseOrSeed('service_categories', CATEGORIES),

  getServices: (): Promise<Service[]> =>
    fromSupabaseOrSeed('services', SERVICES),

  getTailors: (): Promise<Tailor[]> =>
    fromSupabaseOrSeed('tailors', TAILORS),

  getDeliveryPartners: (): Promise<DeliveryPartner[]> =>
    fromSupabaseOrSeed('delivery_partners', DELIVERY_PARTNERS),

  getReviews: (): Promise<Review[]> =>
    fromSupabaseOrSeed('reviews', REVIEWS),

  /** Fetches the signed-in user's own profile row (RLS restricts this to
   *  `auth.uid() = id` — see supabase/017_rls_lockdown.sql). Returns null
   *  if Supabase isn't configured or the row can't be read yet (e.g. the
   *  on_auth_user_created trigger hasn't finished running). */
  getProfileById: async (id: string): Promise<Profile | null> => {
    if (!hasSupabase || !supabase) return null;
    try {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
      if (error || !data) {
        if (error) console.warn(`[api] getProfileById: ${error.message}`);
        return null;
      }
      return data as Profile;
    } catch (err) {
      console.warn(`[api] getProfileById: ${String(err)}`);
      return null;
    }
  },

  /** The signed-in tailor/partner's own registration row, for the
   *  "application under review" / suspended-account views. */
  getTailorByProfileId: async (profileId: string) => {
    if (!hasSupabase || !supabase) return null;
    const { data, error } = await supabase.from('tailors').select('*').eq('profile_id', profileId).maybeSingle();
    if (error) { console.warn(`[api] getTailorByProfileId: ${error.message}`); return null; }
    return data as (Tailor & { status_reason?: string | null }) | null;
  },

  getDeliveryPartnerByProfileId: async (profileId: string) => {
    if (!hasSupabase || !supabase) return null;
    const { data, error } = await supabase.from('delivery_partners').select('*').eq('profile_id', profileId).maybeSingle();
    if (error) { console.warn(`[api] getDeliveryPartnerByProfileId: ${error.message}`); return null; }
    return data as (DeliveryPartner & { status_reason?: string | null }) | null;
  },

  /** Real platform-wide aggregate counts (see supabase/003_platform_stats.sql).
   *  Returns null if Supabase isn't configured or the RPC isn't installed yet —
   *  callers should fall back to locally-derivable numbers in that case. */
  getPlatformStats: async (): Promise<PlatformStats | null> => {
    if (!hasSupabase || !supabase) return null;
    try {
      const { data, error } = await supabase.rpc('platform_stats').single();
      if (error || !data) {
        if (error) console.warn(`[api] platform_stats: ${error.message}`);
        return null;
      }
      return data as PlatformStats;
    } catch (err) {
      console.warn(`[api] platform_stats: ${String(err)}`);
      return null;
    }
  },

  // ---------- writes ----------

  insertProfile: (profile: Profile) =>
    write('insertProfile', () => supabase!.from('profiles').insert(profile)),

  updateProfile: (id: string, patch: Partial<Pick<Profile, 'free_bookings_used' | 'subscription_plan' | 'referral_code' | 'measurements'>>) =>
    write('updateProfile', () => supabase!.from('profiles').update(patch).eq('id', id)),

  insertOrder: (order: Order) =>
    write('insertOrder', () => supabase!.from('orders').insert(orderToRow(order))),

  updateOrder: (id: string, patch: Partial<{ status: Order['status']; stage: Order['stage']; issue: Order['issue']; reviewed: boolean }>) =>
    write('updateOrder', () => supabase!.from('orders').update(patch).eq('id', id)),

  insertReview: (review: Review & { order_id?: string }) =>
    write('insertReview', () => supabase!.from('reviews').insert(review)),

  insertReferral: (input: { referrer_id: string; code: string; credit_amount?: number }) =>
    write('insertReferral', () => supabase!.from('referrals').insert(input)),

  insertTailor: (tailor: Tailor & { profile_id?: string | null }) =>
    write('insertTailor', () =>
      supabase!.from('tailors').insert({ ...tailor, registration_fee_paid: true, admin_approved: false }),
    ),

  updateTailorStatus: (id: string, status: Tailor['status']) =>
    write('updateTailorStatus', () =>
      supabase!.from('tailors').update({ status, admin_approved: status === 'active' }).eq('id', id),
    ),

  insertDeliveryPartner: (partner: DeliveryPartner & { profile_id?: string | null }) =>
    write('insertDeliveryPartner', () =>
      supabase!.from('delivery_partners').insert({ ...partner, registration_fee_paid: true, admin_approved: false }),
    ),

  updateDeliveryStatus: (id: string, status: DeliveryPartner['status']) =>
    write('updateDeliveryStatus', () =>
      supabase!.from('delivery_partners').update({ status, admin_approved: status === 'active' }).eq('id', id),
    ),
};
