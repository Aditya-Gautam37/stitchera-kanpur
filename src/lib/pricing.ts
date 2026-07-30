// ============================================================
// Stitchera — checkout charge + advance-tier logic
// Source of truth for the numbers in the workflow / blueprint:
//   Handling  ₹18 flat, always
//   Surge     ₹10 flat, only 9 PM – 7 AM
//   Delivery  ₹25/km
//   Advance   15% for service charge ₹150–₹500, 30% for ₹500+
// Routing: handling+surge -> company, service -> tailor, delivery -> delivery partner
// ============================================================

import type { ChargeLine, Quote } from './types';

export const HANDLING_FLAT = 18;
export const SURGE_FLAT = 10;
export const DELIVERY_PER_KM = 25;

/** No tailor/delivery partner is chosen up front in the category-first booking
 *  flow (they're auto-assigned after booking), so delivery distance can't be
 *  measured yet — use a flat citywide estimate for the quote shown pre-payment. */
export const ASSUMED_PICKUP_DISTANCE_KM = 3;

/** Surge window is 9 PM (21:00) through 7 AM (07:00). */
export function isSurgeWindow(date = new Date()): boolean {
  const h = date.getHours();
  return h >= 21 || h < 7;
}

/** Advance percentage owed upfront, based on the service charge. */
export function advancePct(serviceCharge: number): number {
  if (serviceCharge >= 500) return 0.3;
  if (serviceCharge >= 150) return 0.15;
  return 0; // below ₹150 no advance tier applies
}

export function deliveryCharge(distanceKm: number): number {
  return Math.round(Math.max(0, distanceKm) * DELIVERY_PER_KM);
}

export function computeQuote(opts: {
  serviceCharge: number;
  distanceKm: number;
  now?: Date;
}): Quote {
  const { serviceCharge, distanceKm } = opts;
  const surgeOn = isSurgeWindow(opts.now);
  const handling = HANDLING_FLAT;
  const surge = surgeOn ? SURGE_FLAT : 0;
  const delivery = deliveryCharge(distanceKm);

  const lines: ChargeLine[] = [
    { key: 'service', label: 'Service charge', amount: serviceCharge, route: 'tailor', note: 'Set by the tailor' },
    { key: 'handling', label: 'Handling charge', amount: handling, route: 'company', note: 'Flat · always' },
  ];
  if (surge > 0) {
    lines.push({ key: 'surge', label: 'Surge charge', amount: surge, route: 'company', note: '9 PM – 7 AM' });
  }
  lines.push({ key: 'delivery', label: 'Delivery charge', amount: delivery, route: 'delivery', note: `${distanceKm} km × ₹${DELIVERY_PER_KM}` });

  const total = lines.reduce((s, l) => s + l.amount, 0);
  const pct = advancePct(serviceCharge);
  // Due now = the service-charge deposit + the company's own flat fees (handling/surge),
  // which are collected upfront regardless of outcome. Delivery charge is deferred —
  // collected by the delivery partner at drop-off, same as the rest of the service charge.
  const advanceDue = Math.round(serviceCharge * pct) + handling + surge;

  return {
    serviceCharge,
    handling,
    surge,
    delivery,
    lines,
    total,
    advancePct: pct,
    advanceDue,
    distanceKm,
    isSurgeWindow: surgeOn,
  };
}

export const rupees = (n: number) =>
  '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });

// ============================================================
// Commission engine (architecture v1 §11)
// Customer pays ₹1000 service charge -> Tailor ₹700 (70%),
// Platform commission ₹250 (25%), City office ₹50 (5%).
// This splits the *service charge* line only — handling/surge/
// delivery routing (above) is unchanged.
// ============================================================

export const TAILOR_SHARE_PCT = 0.7;
export const CITY_OFFICE_SHARE_PCT = 0.05;
export const PLATFORM_COMMISSION_PCT = 1 - TAILOR_SHARE_PCT - CITY_OFFICE_SHARE_PCT; // 0.25

export interface CommissionSplit {
  serviceCharge: number;
  tailorEarning: number;
  platformCommission: number;
  cityOfficeShare: number;
}

export function computeCommission(serviceCharge: number): CommissionSplit {
  const cityOfficeShare = Math.round(serviceCharge * CITY_OFFICE_SHARE_PCT);
  const platformCommission = Math.round(serviceCharge * PLATFORM_COMMISSION_PCT);
  const tailorEarning = serviceCharge - cityOfficeShare - platformCommission;
  return { serviceCharge, tailorEarning, platformCommission, cityOfficeShare };
}
