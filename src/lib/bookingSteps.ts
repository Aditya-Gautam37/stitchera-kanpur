export type BookingStepKey = 'service' | 'address' | 'schedule' | 'garment' | 'review' | 'payment';

export const BOOKING_STEPS: { key: BookingStepKey; label: string }[] = [
  { key: 'service', label: 'Choose Service' },
  { key: 'address', label: 'Address' },
  { key: 'schedule', label: 'Pickup Time' },
  { key: 'garment', label: 'Garment Details' },
  { key: 'review', label: 'Review' },
  { key: 'payment', label: 'Payment' },
];

/** Single source of truth for "Step X of Y" copy — every booking page reads
 *  this instead of hardcoding a count, so the text and the progress bar
 *  below can never drift out of sync with each other again. */
export function stepLabel(current: BookingStepKey): string {
  const idx = BOOKING_STEPS.findIndex((s) => s.key === current);
  return `Step ${idx + 1} of ${BOOKING_STEPS.length}`;
}
