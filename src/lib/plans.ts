// ============================================================
// Stitchera — subscription pricing by role
// Ported verbatim from the approved workflow reference.
// (Blueprint §8/§12.2 flags these as an open client decision —
//  treat as provisional until the founder confirms.)
// ============================================================

import type { Plan, Profile, Role } from './types';

export const PLAN_PRICING: Record<Role, Plan[]> = {
  customer: [
    { name: 'Karigar', price: '₹49/mo', detail: '5 bookings/month' },
    { name: 'Ustad', price: '₹99/mo', detail: '15/month, 10% off handling' },
    { name: 'Meher', price: '₹199/mo', detail: '30/month, priority matching + free delivery over ₹500' },
    { name: 'Shahi', price: '₹399/mo', detail: 'Unlimited, zero handling + 1 free AI unlock' },
  ],
  tailor: [
    { name: 'Karigar', price: '₹99/mo', detail: 'Standard job feed' },
    { name: 'Ustad', price: '₹199/mo', detail: 'Higher search visibility' },
    { name: 'Meher', price: '₹349/mo', detail: 'Unlimited jobs, featured in Top Tailors, lower commission' },
    { name: 'Shahi', price: '₹599/mo', detail: 'Unlimited jobs, homepage badge, lowest commission' },
  ],
  pickup: [
    { name: 'Karigar', price: '₹49/mo', detail: 'Standard assignment' },
    { name: 'Ustad', price: '₹99/mo', detail: 'Priority in coverage area' },
    { name: 'Meher', price: '₹149/mo', detail: 'Priority + guaranteed minimum jobs/day' },
    { name: 'Shahi', price: '₹249/mo', detail: 'Top priority, wider radius, bonus incentives' },
  ],
  delivery: [
    { name: 'Karigar', price: '₹49/mo', detail: 'Standard assignment' },
    { name: 'Ustad', price: '₹99/mo', detail: 'Priority in coverage area' },
    { name: 'Meher', price: '₹149/mo', detail: 'Priority + guaranteed minimum jobs/day' },
    { name: 'Shahi', price: '₹249/mo', detail: 'Top priority, wider radius, bonus incentives' },
  ],
  // City Managers and Administrators are appointed staff, not marketplace
  // subscribers — no plan tiers.
  city_manager: [],
  admin: [],
};

export const FREE_BOOKINGS = 3; // customers get 3 free bookings before a plan is required

/** How many of the customer's free bookings are left — full allowance for a
 *  signed-out visitor (nothing spent yet), never below zero. */
export function bookingsRemainingFree(profile: Profile | null): number {
  if (!profile) return FREE_BOOKINGS;
  return Math.max(0, FREE_BOOKINGS - profile.free_bookings_used);
}

/** True once a signed-in customer has used all free bookings and has no active plan. */
export function needsSubscription(profile: Profile | null): boolean {
  return Boolean(profile && profile.free_bookings_used >= FREE_BOOKINGS && !profile.subscription_plan);
}

export const REGISTRATION_FEE = {
  tailor: 199,
  pickup: 79,
  delivery: 79,
} as const;
