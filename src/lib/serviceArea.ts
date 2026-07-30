// ============================================================
// Stitchera — service-area check (architecture v1 journey §4)
//
// Single-city pilot: every tailor and delivery partner in seed.ts operates
// out of Kanpur (see AdminAnalytics.tsx's "single-city pilot" note), so
// there's no real coverage-radius/geocoding backend to check against yet.
// This is the honest MVP approximation — a plain city-name match — done
// client-side so a customer can't complete a booking Stitchera has no one
// to fulfil. Replace with a real polygon/radius lookup once pickup/delivery
// partners carry coordinates.
// ============================================================

export const SERVICE_CITY = 'Kanpur';

export function isInServiceArea(city: string): boolean {
  return city.trim().toLowerCase() === SERVICE_CITY.toLowerCase();
}
