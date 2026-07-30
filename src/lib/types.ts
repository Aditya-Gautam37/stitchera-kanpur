// ============================================================
// Stitchera — domain types
// ============================================================

// 'pickup' and 'delivery' are distinct roles (see architecture v1 §3 —
// Pickup Executive collects fabric/measurements, Delivery Executive drops
// off the finished garment). 'city_manager' and 'admin' are never
// self-registered via public sign-up — see supabase/009_auth_identity_link.sql's
// handle_new_auth_user() trigger, which forces any signup claiming one of
// these two roles down to 'customer' instead. They're created/promoted only
// through a secure, admin-only database operation.
export type Role = 'customer' | 'tailor' | 'pickup' | 'delivery' | 'city_manager' | 'admin';

/** The four roles selectable during public self-registration. */
export const PUBLIC_ROLES: Role[] = ['customer', 'tailor', 'pickup', 'delivery'];

export const MEMBER_ID_PREFIX: Record<Role, string> = {
  customer: 'CUS', tailor: 'TLR', pickup: 'PUP', delivery: 'DLY', city_manager: 'CTM', admin: 'ADM',
};

/** Body measurements captured at pickup and reused on future orders (architecture v1 §6). */
export interface Measurements {
  chest?: number;
  waist?: number;
  shoulder?: number;
  sleeve?: number;
  height?: number;
  neck?: number;
  hip?: number;
}

export interface Profile {
  id: string; // equals auth.users.id — see supabase/009_auth_identity_link.sql
  name: string;
  email: string;
  phone: string; // contact field only — never a login credential
  role: Role;
  city: string;
  member_id: string | null; // e.g. "CUS-000124" — assigned by a DB trigger, never client-generated
  free_bookings_used: number; // customers get 3 free before a plan is required
  subscription_plan: PlanName | null;
  referral_code: string | null;
  measurements?: Measurements | null;
  created_at: string;
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  blurb: string;
  delivery_time?: string;   // e.g. "3-5 days" — shown on the Service Details screen
  faqs?: { q: string; a: string }[];
}

/** A saved pickup/delivery address (architecture v1 journey §5). Kept local to the
 *  browser only — not synced to Supabase, since there's no real per-user auth session
 *  to scope it to yet (see AppContext). */
export interface Address {
  id: string;
  label: string;    // "Home", "Office", etc.
  line1: string;
  area: string;
  city: string;
  pincode: string;
}

export interface Service {
  id: string;
  category_slug: string;
  name: string;
  blurb: string;
  base_price: number; // suggested service charge (tailor may override)
}

export interface Tailor {
  id: string;
  name: string;
  shop: string;
  area: string;          // e.g. "Civil Lines"
  city: string;          // e.g. "Kanpur"
  rating: number;        // 0..5
  reviews_count: number;
  price_from: number;    // starting service charge
  specialties: string[]; // category slugs
  status: 'active' | 'pending' | 'suspended';
  featured: boolean;
  created_at?: string;
}

export interface DeliveryPartner {
  id: string;
  name: string;
  city: string;
  coverage_radius_km: number;
  vehicle: string;
  /** Pickup Executive vs Delivery Executive — see architecture v1 §3. Defaults to 'delivery'. */
  role: 'pickup' | 'delivery';
  status: 'active' | 'pending' | 'suspended';
  created_at?: string;
}

export type PlanName = 'Karigar' | 'Ustad' | 'Meher' | 'Shahi';

export interface Plan {
  name: PlanName;
  price: string;   // display string e.g. "₹49/mo"
  detail: string;
}

export interface Review {
  id: string;
  author: string;
  role: Role;
  target: string;   // who/what is being reviewed
  rating: number;
  body: string;
  created_at: string;
}

// ---- checkout / booking ----

export type PaymentMethod = 'online' | 'cod';

export interface ChargeLine {
  key: string;
  label: string;
  amount: number;
  route: 'company' | 'tailor' | 'delivery';
  note?: string;
}

export interface Quote {
  serviceCharge: number;
  handling: number;
  surge: number;
  delivery: number;
  lines: ChargeLine[];
  total: number;
  advancePct: number;     // 0, 0.15 or 0.30
  advanceDue: number;     // amount due upfront at checkout
  distanceKm: number;
  isSurgeWindow: boolean;
}

/** Accumulates as the customer moves through the booking journey (Choose a Service ->
 *  Service Details -> Address -> Schedule -> Garment Details -> Review -> Payment).
 *  Persisted so a refresh mid-flow doesn't lose progress; cleared once the order is placed. */
export interface BookingDraft {
  categorySlug: string | null;
  serviceId: string | null;
  serviceName: string | null;
  serviceCharge: number;
  addressId: string | null;
  pickupDate: string | null;   // ISO date, e.g. "2026-08-02"
  pickupSlot: string | null;   // "morning" | "afternoon" | "evening"
  fabricType: string;
  quantity: number;
  notes: string;
  measurementChoice: 'saved' | 'new' | 'pickup';
  measurements: Measurements;
  /** Explicit opt-in to storing freshly-entered measurements — sensitive personal
   *  data (architecture v1 journey §6). Only meaningful when measurementChoice
   *  is 'new'; reusing already-saved measurements doesn't need re-consent, and
   *  'pickup' collects no measurements at all yet so there's nothing to consent to. */
  measurementsConsent: boolean;
  hasReferenceImage: boolean;
  paymentMethod: PaymentMethod;
}

export const EMPTY_BOOKING_DRAFT: BookingDraft = {
  categorySlug: null,
  serviceId: null,
  serviceName: null,
  serviceCharge: 0,
  addressId: null,
  pickupDate: null,
  pickupSlot: null,
  fabricType: '',
  quantity: 1,
  notes: '',
  measurementChoice: 'saved',
  measurements: {},
  measurementsConsent: false,
  hasReferenceImage: false,
  paymentMethod: 'online',
};

/** Granular pipeline position shown as the "Live Order Tracking" checklist (architecture v1 §8/§9). */
export type OrderStage =
  | 'booked'
  | 'pickup_assigned'
  | 'picked_up'
  | 'tailor_assigned'
  | 'cutting'
  | 'stitching'
  | 'finishing'
  | 'quality_check'
  | 'out_for_delivery'
  | 'delivered';

export const ORDER_STAGES: { key: OrderStage; label: string }[] = [
  { key: 'booked', label: 'Order Confirmed' },
  { key: 'pickup_assigned', label: 'Pickup Assigned' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'tailor_assigned', label: 'Tailor Assigned' },
  { key: 'cutting', label: 'Cutting' },
  { key: 'stitching', label: 'Stitching Started' },
  { key: 'finishing', label: 'Finishing' },
  { key: 'quality_check', label: 'Quality Check' },
  { key: 'out_for_delivery', label: 'Out For Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

/** Which coarse status bucket (used for admin/stats aggregation) a fine-grained stage belongs to. */
export function statusForStage(stage: OrderStage): Order['status'] {
  if (stage === 'delivered') return 'completed';
  if (stage === 'booked' || stage === 'pickup_assigned') return 'pending';
  return 'in_progress';
}

export function stageLabel(stage: OrderStage): string {
  return ORDER_STAGES.find((s) => s.key === stage)?.label ?? stage;
}

/** The next stage in the fixed pipeline, or the same stage if already at the end. */
export function nextOrderStage(current: OrderStage): OrderStage {
  const idx = ORDER_STAGES.findIndex((s) => s.key === current);
  return idx >= 0 && idx < ORDER_STAGES.length - 1 ? ORDER_STAGES[idx + 1].key : current;
}

// ---- failure handling ----
// Defined transitions for the "what could go wrong" scenarios (see product notes):
// pickup declined, tailor declined, customer unavailable at pickup, reschedule
// requested, tailor misses the deadline. "Payment succeeds but booking creation
// fails" isn't user-triggerable here — local state is written before the
// best-effort Supabase write (see api.ts), so that specific failure mode is
// already mitigated by the existing local-first architecture rather than
// needing its own status.
export type OrderIssueType =
  | 'pickup_declined'
  | 'tailor_declined'
  | 'customer_unavailable'
  | 'reschedule_requested'
  | 'deadline_missed';

export const ORDER_ISSUE_LABEL: Record<OrderIssueType, string> = {
  pickup_declined: 'Pickup executive declined',
  tailor_declined: 'Tailor declined the order',
  customer_unavailable: 'Customer unavailable at pickup',
  reschedule_requested: 'Reschedule requested',
  deadline_missed: 'Tailor missed the deadline',
};

export interface OrderIssue {
  type: OrderIssueType;
  note?: string;
  at: string;
}

/** One entry in an order's audit trail — appended, never overwritten, so the
 *  full history survives even after the current stage/status has moved on. */
export interface OrderEvent {
  label: string;
  at: string;
}

export interface Order {
  id: string;
  customerId: string;
  tailorId: string;
  tailorName: string;
  serviceName: string;
  quote: Quote;
  paymentMethod: PaymentMethod;
  status: 'pending' | 'in_progress' | 'completed' | 'disputed' | 'cancelled';
  stage: OrderStage;
  measurements?: Measurements | null;
  /** True when the customer chose to have measurements taken in person by the
   *  pickup executive rather than entering or reusing them at booking time. */
  measurementsAtPickup?: boolean;
  // Garment + pickup details captured during the booking journey (§7 Garment Details, §6 Pickup Schedule).
  fabricType?: string;
  quantity?: number;
  notes?: string;
  addressLine?: string;
  pickupDate?: string;
  pickupSlot?: string;
  issue?: OrderIssue | null;
  history: OrderEvent[];
  reviewed: boolean;
  created_at: string;
}

// ---- support tickets ----
// Kept local to the browser (like addresses/bookingDraft) rather than synced
// to Supabase — there's no ticketing backend yet, and nothing in this app
// reads orders back cross-session anyway (Admin only ever sees "this
// session"'s orders), so persisting tickets server-side wouldn't be read by
// anything either. Promote this to a real table + RLS policies once there's
// an actual multi-session admin surface that needs it.

export type TicketPriority = 'low' | 'medium' | 'high';
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface SupportTicket {
  id: string;
  orderId: string;
  customerId: string;
  issueType: OrderIssueType;
  priority: TicketPriority;
  assignedTo: string | null;
  notes: string;
  resolution: string | null;
  status: TicketStatus;
  createdAt: string;
  closedAt: string | null;
}

/** Real, platform-wide aggregate counts from Supabase (via the platform_stats() RPC) —
 *  never row-level data, safe to read with the anon key even though profiles/orders
 *  keep owner-scoped RLS. Null when Supabase isn't configured or the call fails. */
export interface PlatformStats {
  customers_count: number;
  tailors_active: number;
  pickup_active: number;
  delivery_active: number;
  orders_pending: number;
  orders_in_progress: number;
  orders_completed: number;
  orders_disputed: number;
  orders_cancelled: number;
  gmv_total: number;
  cod_collected: number;
  online_collected: number;
  company_upi: number;
  tailor_payouts: number;
  delivery_payouts: number;
  /** Commission engine split of service charges, architecture v1 §11. */
  platform_commission: number;
  city_office_share: number;
  subs_karigar: number;
  subs_ustad: number;
  subs_meher: number;
  subs_shahi: number;
}
