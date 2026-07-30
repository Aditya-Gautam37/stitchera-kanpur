// ============================================================
// Stitchera — shared date/slot formatting for the booking journey
// ============================================================

export const SLOT_LABEL: Record<string, string> = {
  morning: 'Morning (9 AM – 12 PM)',
  afternoon: 'Afternoon (12 PM – 4 PM)',
  evening: 'Evening (4 PM – 8 PM)',
};

/** Max pickups a single date+slot window can hold (architecture v1 journey §5 —
 *  "the slot should be temporarily reserved to prevent two customers from
 *  booking the same capacity"). There's no live pickup-partner roster to check
 *  real capacity against yet, so this is a flat per-slot ceiling checked
 *  against this browser session's own orders — the same "this session"
 *  approximation used throughout the app (see matching.ts, Admin.tsx). Replace
 *  with a real partner-roster lookup once one exists. */
export const SLOT_CAPACITY = 4;

/** Short slot window only, e.g. "9 AM – 12 PM" — for compact summary cards. */
export const SLOT_WINDOW: Record<string, string> = {
  morning: '9 AM – 12 PM',
  afternoon: '12 PM – 4 PM',
  evening: '4 PM – 8 PM',
};

/** "Today" / "Tomorrow" / weekday name (within a week) / full date otherwise —
 *  so summary cards read the way a customer actually thinks about pickup day. */
export function friendlyDate(iso?: string | null): string {
  if (!iso) return '—';
  const target = new Date(iso);
  target.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays > 1 && diffDays < 7) return target.toLocaleDateString('en-IN', { weekday: 'long' });
  return target.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Estimated delivery = pickup date + a fixed lead time (no live tailor queue to read from yet). */
export function estimatedDeliveryIso(pickupDate?: string | null, leadDays = 5): string | null {
  if (!pickupDate) return null;
  const d = new Date(pickupDate);
  d.setDate(d.getDate() + leadDays);
  return d.toISOString().slice(0, 10);
}
