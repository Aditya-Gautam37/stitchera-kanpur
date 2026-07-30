// ============================================================
// Stitchera — global app state
// Real Supabase email/password auth (see supabase/009_auth_identity_link.sql
// through 017_rls_lockdown.sql), plus orders/booking-draft/local state
// alongside it. Mocked demo auth is preserved ONLY behind the explicit
// VITE_AUTH_DEV_MODE flag, for local development — never on by default.
// ============================================================

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  Profile, Role, PlanName, PaymentMethod, Quote, Review, Tailor, DeliveryPartner, Order, Measurements,
  Address, BookingDraft, OrderIssueType, OrderIssue, SupportTicket, TicketPriority,
} from '../lib/types';
import { statusForStage, stageLabel, nextOrderStage, EMPTY_BOOKING_DRAFT, ORDER_ISSUE_LABEL, PUBLIC_ROLES } from '../lib/types';
import { bookingsRemainingFree as getBookingsRemainingFree, needsSubscription as getNeedsSubscription } from '../lib/plans';
import { api } from '../lib/api';
import { supabase, hasSupabase } from '../lib/supabase';
import { AppContext } from './useApp';

export type { Order };

export interface AuthResult {
  error: string | null;
  needsEmailConfirmation?: boolean;
}

// The mocked demo login stays reachable ONLY behind this explicit flag, so
// a real deployment can never accidentally fall back to it. It's also
// forced on when Supabase isn't configured at all (nothing to
// authenticate against otherwise) — with a loud console warning so that
// is never mistaken for real auth in a real deployment.
export const DEV_AUTH_MODE = import.meta.env.VITE_AUTH_DEV_MODE === 'true' || !hasSupabase;
if (!hasSupabase) {
  console.warn(
    '[auth] VITE_SUPABASE_URL/ANON_KEY are not set — falling back to mocked demo authentication. ' +
    'This must never be true in a real production deployment.',
  );
}

interface AiCredits {
  bodyType: number;
  matching: number;
}

interface AppState {
  profile: Profile | null;
  orders: Order[];
  userReviews: Review[];
  aiCredits: AiCredits;
  registeredTailors: Tailor[];
  registeredDelivery: DeliveryPartner[];
  cityManagers: Profile[];
  addresses: Address[];
  bookingDraft: BookingDraft;
  supportTickets: SupportTicket[];
}

const STORAGE_KEY = 'stitchera_state_v1';
const ZERO_CREDITS: AiCredits = { bodyType: 0, matching: 0 };

/** Backfills fields added to the Order shape after some orders were already
 *  persisted (e.g. `history`, added once event-timeline tracking shipped) —
 *  without this, an order saved under an older schema version crashes every
 *  page that reads it (Admin.tsx's activity feed, OrderDetail.tsx's timeline,
 *  advanceOrderStage/flagOrderIssue's `[...o.history, …]` spreads) with
 *  "o.history is not iterable" the moment it's touched. */
function normalizeOrder(o: Order): Order {
  return { ...o, history: o.history ?? [], reviewed: o.reviewed ?? false };
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      return {
        profile: parsed.profile ?? null,
        orders: (parsed.orders ?? []).map(normalizeOrder),
        userReviews: parsed.userReviews ?? [],
        aiCredits: parsed.aiCredits ?? ZERO_CREDITS,
        registeredTailors: parsed.registeredTailors ?? [],
        registeredDelivery: parsed.registeredDelivery ?? [],
        cityManagers: parsed.cityManagers ?? [],
        addresses: parsed.addresses ?? [],
        bookingDraft: parsed.bookingDraft ?? EMPTY_BOOKING_DRAFT,
        supportTickets: parsed.supportTickets ?? [],
      };
    }
  } catch {
    /* ignore corrupt storage */
  }
  return {
    profile: null, orders: [], userReviews: [], aiCredits: ZERO_CREDITS, registeredTailors: [], registeredDelivery: [],
    cityManagers: [], addresses: [], bookingDraft: EMPTY_BOOKING_DRAFT, supportTickets: [],
  };
}

function genReferral(name: string) {
  const base = name.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 5) || 'STCH';
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${base}${suffix}`;
}

export interface AppContextValue extends AppState {
  isSignedIn: boolean;
  authLoading: boolean; // true while restoring a session on initial load — see App.tsx's ProtectedRoute
  devAuthMode: boolean;
  register: (input: { name: string; phone: string; role: Role; city: string }) => Profile; // mocked demo path — devAuthMode only
  registerEmail: (input: { name: string; email: string; password: string; phone: string; city: string; role: Role }) => Promise<AuthResult>;
  signInEmail: (email: string, password: string) => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  updatePassword: (newPassword: string) => Promise<AuthResult>;
  signOut: () => void;
  placeOrder: (input: {
    tailorId: string; tailorName: string; serviceName: string; quote: Quote; paymentMethod: PaymentMethod;
    measurements?: Measurements | null; measurementsAtPickup?: boolean; fabricType?: string; quantity?: number; notes?: string;
    addressLine?: string; pickupDate?: string; pickupSlot?: string;
  }) => Order;
  leaveReview: (orderId: string, rating: number, body: string) => string | null; // returns referral code if newly issued
  subscribe: (plan: PlanName) => void;
  bookingsRemainingFree: number;
  needsSubscription: boolean;
  aiCredits: AiCredits;
  buyAiCredits: (kind: keyof AiCredits) => void;
  consumeAiCredit: (kind: keyof AiCredits) => boolean;
  registerTailorProfile: (input: { name: string; shop: string; area: string; city: string; priceFrom: number; specialties: string[]; profileId?: string }) => Tailor;
  registerDeliveryProfile: (input: { name: string; city: string; coverageRadiusKm: number; vehicle: string; role: 'pickup' | 'delivery'; profileId?: string }) => DeliveryPartner;
  approveTailor: (id: string) => void;
  suspendTailor: (id: string) => void;
  approveDelivery: (id: string) => void;
  suspendDelivery: (id: string) => void;
  saveMeasurements: (measurements: Measurements) => void;
  advanceOrderStage: (orderId: string) => void;
  addCityManager: (input: { name: string; phone: string; city: string }) => Profile;
  addAddress: (input: Omit<Address, 'id'>) => Address;
  removeAddress: (id: string) => void;
  updateBookingDraft: (patch: Partial<BookingDraft>) => void;
  clearBookingDraft: () => void;
  flagOrderIssue: (orderId: string, type: OrderIssueType, note?: string) => void;
  resolveOrderIssue: (orderId: string) => void;
  createSupportTicket: (input: { orderId: string; issueType: OrderIssueType; priority?: TicketPriority; notes?: string }) => SupportTicket;
  updateSupportTicket: (id: string, patch: Partial<Pick<SupportTicket, 'priority' | 'assignedTo' | 'notes' | 'status' | 'resolution'>>) => void;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());
  // Dev mode never needs to wait for anything — there's no real session to
  // restore. Real mode starts "loading" until getSession() resolves, so
  // ProtectedRoute doesn't flash a redirect-to-signin before a still-valid
  // session has had a chance to load.
  const [authLoading, setAuthLoading] = useState(!DEV_AUTH_MODE);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // ---------- real Supabase Auth session restoration ----------
  useEffect(() => {
    if (DEV_AUTH_MODE || !supabase) return;
    let active = true;

    async function loadProfileForSession(userId: string) {
      const profile = await api.getProfileById(userId);
      if (active) setState((s) => ({ ...s, profile }));
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) loadProfileForSession(data.session.user.id);
      if (active) setAuthLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) loadProfileForSession(session.user.id);
      else if (active) setState((s) => ({ ...s, profile: null }));
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mocked demo path — devAuthMode only. Never called from the real
  // registration form; see registerEmail below for real signup.
  const register: AppContextValue['register'] = ({ name, phone, role, city }) => {
    const profile: Profile = {
      id: crypto.randomUUID(),
      name,
      email: `${phone.replace(/\D/g, '') || 'demo'}@demo.stitchera.local`,
      phone,
      role,
      city,
      member_id: null,
      free_bookings_used: 0,
      subscription_plan: null,
      referral_code: null,
      created_at: new Date().toISOString(),
    };
    setState((s) => ({ ...s, profile }));
    api.insertProfile(profile);
    return profile;
  };

  const registerEmail: AppContextValue['registerEmail'] = async ({ name, email, password, phone, city, role }) => {
    if (!supabase) return { error: 'Authentication is not configured for this environment.' };
    const safeRole = PUBLIC_ROLES.includes(role) ? role : 'customer';
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { name: name.trim(), phone, city, role: safeRole } },
    });
    if (error) return { error: error.message };
    if (!data.session) {
      // Email confirmation is required before a session exists yet.
      return { error: null, needsEmailConfirmation: true };
    }
    return { error: null };
  };

  const signInEmail: AppContextValue['signInEmail'] = async (email, password) => {
    if (!supabase) return { error: 'Authentication is not configured for this environment.' };
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('invalid login') || msg.includes('invalid credentials')) {
        return { error: 'Incorrect email or password.' };
      }
      if (msg.includes('email not confirmed')) {
        return { error: 'Please confirm your email address before signing in — check your inbox.' };
      }
      return { error: error.message };
    }
    return { error: null };
  };

  const sendPasswordReset: AppContextValue['sendPasswordReset'] = async (email) => {
    if (!supabase) return { error: 'Authentication is not configured for this environment.' };
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error: error ? error.message : null };
  };

  const updatePassword: AppContextValue['updatePassword'] = async (newPassword) => {
    if (!supabase) return { error: 'Authentication is not configured for this environment.' };
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return { error: error ? error.message : null };
  };

  const signOut = () => {
    if (!DEV_AUTH_MODE && supabase) {
      void supabase.auth.signOut();
    }
    setState((s) => ({ ...s, profile: null }));
  };

  const placeOrder: AppContextValue['placeOrder'] = ({
    tailorId, tailorName, serviceName, quote, paymentMethod, measurements, measurementsAtPickup,
    fabricType, quantity, notes, addressLine, pickupDate, pickupSlot,
  }) => {
    const now = new Date().toISOString();
    const order: Order = {
      id: crypto.randomUUID(),
      customerId: state.profile?.id ?? 'guest',
      tailorId,
      tailorName,
      serviceName,
      quote,
      paymentMethod,
      status: 'pending',
      stage: 'booked',
      measurements: measurementsAtPickup ? null : (measurements ?? state.profile?.measurements ?? null),
      measurementsAtPickup,
      fabricType,
      quantity,
      notes,
      addressLine,
      pickupDate,
      pickupSlot,
      history: [{ label: 'Booking Created', at: now }],
      reviewed: false,
      created_at: now,
    };
    setState((s) => ({
      ...s,
      orders: [order, ...s.orders],
      profile: s.profile
        ? { ...s.profile, free_bookings_used: s.profile.free_bookings_used + 1 }
        : s.profile,
    }));
    api.insertOrder(order);
    if (state.profile) {
      api.updateProfile(state.profile.id, { free_bookings_used: state.profile.free_bookings_used + 1 });
    }
    return order;
  };

  const leaveReview: AppContextValue['leaveReview'] = (orderId, rating, body) => {
    const order = state.orders.find((o) => o.id === orderId);
    const profile = state.profile;
    const isFirstCode = Boolean(profile && !profile.referral_code);
    const issuedCode = profile ? (profile.referral_code ?? genReferral(profile.name)) : null;
    const review: Review | null = order && profile
      ? {
          id: crypto.randomUUID(),
          author: profile.name,
          role: profile.role,
          target: order.tailorName,
          rating,
          body,
          created_at: new Date().toISOString(),
        }
      : null;

    setState((s) => {
      const orders = s.orders.map((o) => (o.id === orderId ? { ...o, reviewed: true } : o));
      const nextProfile = s.profile && issuedCode ? { ...s.profile, referral_code: issuedCode } : s.profile;
      return { ...s, orders, profile: nextProfile, userReviews: review ? [review, ...s.userReviews] : s.userReviews };
    });

    if (order) {
      api.updateOrder(order.id, { reviewed: true });
    }
    if (review) {
      api.insertReview({ ...review, order_id: order!.id });
    }
    if (profile && issuedCode && isFirstCode) {
      api.updateProfile(profile.id, { referral_code: issuedCode });
      api.insertReferral({ referrer_id: profile.id, code: issuedCode, credit_amount: 50 });
    }

    return issuedCode;
  };

  const subscribe = (plan: PlanName) => {
    setState((s) => (s.profile ? { ...s, profile: { ...s.profile, subscription_plan: plan } } : s));
    if (state.profile) api.updateProfile(state.profile.id, { subscription_plan: plan });
  };

  const buyAiCredits = (kind: keyof AiCredits) => {
    setState((s) => ({ ...s, aiCredits: { ...s.aiCredits, [kind]: 3 } }));
  };

  const consumeAiCredit = (kind: keyof AiCredits): boolean => {
    let ok = false;
    setState((s) => {
      if (s.aiCredits[kind] <= 0) return s;
      ok = true;
      return { ...s, aiCredits: { ...s.aiCredits, [kind]: s.aiCredits[kind] - 1 } };
    });
    return ok;
  };

  const registerTailorProfile: AppContextValue['registerTailorProfile'] = ({ name, shop, area, city, priceFrom, specialties, profileId }) => {
    const tailor: Tailor = {
      id: crypto.randomUUID(),
      name,
      shop,
      area,
      city,
      rating: 0,
      reviews_count: 0,
      price_from: priceFrom,
      specialties,
      status: 'pending',
      featured: false,
      created_at: new Date().toISOString(),
    };
    setState((s) => ({ ...s, registeredTailors: [tailor, ...s.registeredTailors] }));
    api.insertTailor({ ...tailor, profile_id: profileId ?? null });
    return tailor;
  };

  const registerDeliveryProfile: AppContextValue['registerDeliveryProfile'] = ({ name, city, coverageRadiusKm, vehicle, role, profileId }) => {
    const partner: DeliveryPartner = {
      id: crypto.randomUUID(),
      name,
      city,
      coverage_radius_km: coverageRadiusKm,
      vehicle,
      role,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    setState((s) => ({ ...s, registeredDelivery: [partner, ...s.registeredDelivery] }));
    api.insertDeliveryPartner({ ...partner, profile_id: profileId ?? null });
    return partner;
  };

  const approveTailor = (id: string) => {
    setState((s) => ({ ...s, registeredTailors: s.registeredTailors.map((t) => (t.id === id ? { ...t, status: 'active' } : t)) }));
    api.updateTailorStatus(id, 'active');
  };
  const suspendTailor = (id: string) => {
    setState((s) => ({ ...s, registeredTailors: s.registeredTailors.map((t) => (t.id === id ? { ...t, status: 'suspended' } : t)) }));
    api.updateTailorStatus(id, 'suspended');
  };
  const approveDelivery = (id: string) => {
    setState((s) => ({ ...s, registeredDelivery: s.registeredDelivery.map((d) => (d.id === id ? { ...d, status: 'active' } : d)) }));
    api.updateDeliveryStatus(id, 'active');
  };
  const suspendDelivery = (id: string) => {
    setState((s) => ({ ...s, registeredDelivery: s.registeredDelivery.map((d) => (d.id === id ? { ...d, status: 'suspended' } : d)) }));
    api.updateDeliveryStatus(id, 'suspended');
  };

  const saveMeasurements = (measurements: Measurements) => {
    setState((s) => (s.profile ? { ...s, profile: { ...s.profile, measurements } } : s));
    if (state.profile) api.updateProfile(state.profile.id, { measurements });
  };

  const advanceOrderStage = (orderId: string) => {
    const now = new Date().toISOString();
    setState((s) => ({
      ...s,
      orders: s.orders.map((o) => {
        if (o.id !== orderId) return o;
        const next = nextOrderStage(o.stage);
        if (next === o.stage) return o;
        return { ...o, stage: next, status: statusForStage(next), history: [...o.history, { label: stageLabel(next), at: now }] };
      }),
    }));
    const order = state.orders.find((o) => o.id === orderId);
    if (order) {
      const next = nextOrderStage(order.stage);
      api.updateOrder(orderId, { stage: next, status: statusForStage(next) });
    }
  };

  // Reschedule requests don't block the pipeline — the other four are treated
  // as "needs attention" and surface in the disputed bucket until resolved.
  const DISRUPTIVE_ISSUES: OrderIssueType[] = ['pickup_declined', 'tailor_declined', 'customer_unavailable', 'deadline_missed'];

  const flagOrderIssue: AppContextValue['flagOrderIssue'] = (orderId, type, note) => {
    const now = new Date().toISOString();
    const issue: OrderIssue = { type, note, at: now };
    const forcesDispute = DISRUPTIVE_ISSUES.includes(type);
    setState((s) => ({
      ...s,
      orders: s.orders.map((o) => (o.id === orderId
        ? { ...o, issue, status: forcesDispute ? 'disputed' : o.status, history: [...o.history, { label: `Flagged: ${ORDER_ISSUE_LABEL[type]}`, at: now }] }
        : o)),
    }));
    api.updateOrder(orderId, forcesDispute ? { issue, status: 'disputed' } : { issue });
  };

  const resolveOrderIssue = (orderId: string) => {
    const now = new Date().toISOString();
    const order = state.orders.find((o) => o.id === orderId);
    const restoredStatus = order ? statusForStage(order.stage) : undefined;
    setState((s) => ({
      ...s,
      orders: s.orders.map((o) => (o.id === orderId
        ? { ...o, issue: null, status: statusForStage(o.stage), history: [...o.history, { label: 'Issue resolved', at: now }] }
        : o)),
    }));
    if (restoredStatus) api.updateOrder(orderId, { issue: null, status: restoredStatus });
  };

  const createSupportTicket: AppContextValue['createSupportTicket'] = ({ orderId, issueType, priority = 'medium', notes = '' }) => {
    const order = state.orders.find((o) => o.id === orderId);
    const ticket: SupportTicket = {
      id: crypto.randomUUID(),
      orderId,
      customerId: order?.customerId ?? state.profile?.id ?? 'guest',
      issueType,
      priority,
      assignedTo: null,
      notes,
      resolution: null,
      status: 'open',
      createdAt: new Date().toISOString(),
      closedAt: null,
    };
    setState((s) => ({ ...s, supportTickets: [ticket, ...s.supportTickets] }));
    flagOrderIssue(orderId, issueType, notes || undefined);
    return ticket;
  };

  const updateSupportTicket: AppContextValue['updateSupportTicket'] = (id, patch) => {
    const closing = patch.status === 'resolved' || patch.status === 'closed';
    setState((s) => ({
      ...s,
      supportTickets: s.supportTickets.map((t) => (t.id === id
        ? { ...t, ...patch, closedAt: closing ? (t.closedAt ?? new Date().toISOString()) : t.closedAt }
        : t)),
    }));
    if (closing) {
      const ticket = state.supportTickets.find((t) => t.id === id);
      if (ticket) resolveOrderIssue(ticket.orderId);
    }
  };

  const addAddress: AppContextValue['addAddress'] = (input) => {
    const address: Address = { id: crypto.randomUUID(), ...input };
    setState((s) => ({ ...s, addresses: [address, ...s.addresses] }));
    return address;
  };

  const removeAddress = (id: string) => {
    setState((s) => ({ ...s, addresses: s.addresses.filter((a) => a.id !== id) }));
  };

  const updateBookingDraft = (patch: Partial<BookingDraft>) => {
    setState((s) => ({ ...s, bookingDraft: { ...s.bookingDraft, ...patch } }));
  };

  const clearBookingDraft = () => {
    setState((s) => ({ ...s, bookingDraft: EMPTY_BOOKING_DRAFT }));
  };

  const addCityManager: AppContextValue['addCityManager'] = ({ name, phone, city }) => {
    const manager: Profile = {
      id: crypto.randomUUID(),
      name,
      email: `${phone.replace(/\D/g, '') || 'city-manager'}@demo.stitchera.local`,
      phone,
      role: 'city_manager',
      city,
      member_id: null,
      free_bookings_used: 0,
      subscription_plan: null,
      referral_code: null,
      created_at: new Date().toISOString(),
    };
    setState((s) => ({ ...s, cityManagers: [manager, ...s.cityManagers] }));
    api.insertProfile(manager);
    return manager;
  };

  const bookingsRemainingFree = getBookingsRemainingFree(state.profile);
  const needsSubscription = getNeedsSubscription(state.profile);

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      isSignedIn: Boolean(state.profile),
      authLoading,
      devAuthMode: DEV_AUTH_MODE,
      register,
      registerEmail,
      signInEmail,
      sendPasswordReset,
      updatePassword,
      signOut,
      placeOrder,
      leaveReview,
      subscribe,
      bookingsRemainingFree,
      needsSubscription,
      buyAiCredits,
      consumeAiCredit,
      registerTailorProfile,
      registerDeliveryProfile,
      approveTailor,
      suspendTailor,
      approveDelivery,
      suspendDelivery,
      saveMeasurements,
      advanceOrderStage,
      addCityManager,
      addAddress,
      removeAddress,
      updateBookingDraft,
      clearBookingDraft,
      flagOrderIssue,
      resolveOrderIssue,
      createSupportTicket,
      updateSupportTicket,
    }),
    [
      state, authLoading, bookingsRemainingFree, needsSubscription,
      leaveReview, saveMeasurements, resolveOrderIssue, updateSupportTicket,
      placeOrder, subscribe, flagOrderIssue, createSupportTicket, advanceOrderStage,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
