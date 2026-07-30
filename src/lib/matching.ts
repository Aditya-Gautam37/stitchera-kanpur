// ============================================================
// Stitchera — tailor matching / assignment engine
//
// Weighted scoring per the product spec:
//   40% Availability · 25% Distance · 20% Rating · 10% Skill match · 5% Workload
//
// Honest caveat: there's no live tailor queue or geocoding backend yet, so two
// of the five signals are proxies —
//   - Availability/Workload are both derived from how many of THIS BROWSER
//     SESSION's local orders are currently assigned to a tailor (same
//     "this session" limitation as the rest of the local-first demo data —
//     see Admin.tsx). A real deployment would read live acceptance/capacity
//     state from the tailor's own app instead.
//   - Distance is approximated by area/city match against the pickup address
//     since tailors and addresses don't carry real coordinates.
// Replace those two once the corresponding backend signals exist; the
// weighting and shape of scoreTailor() stay the same.
// ============================================================

import type { Tailor, Order } from './types';

export const MATCH_WEIGHTS = {
  availability: 0.4,
  distance: 0.25,
  rating: 0.2,
  skillMatch: 0.1,
  workload: 0.05,
} as const;

export interface MatchContext {
  categorySlug: string | null;
  customerArea?: string;
  customerCity?: string;
  /** Orders visible in this session — used only to approximate current tailor workload. */
  orders: Order[];
}

export interface ScoreBreakdown {
  availability: number;
  distance: number;
  rating: number;
  skillMatch: number;
  workload: number;
}

export interface ScoredTailor {
  tailor: Tailor;
  score: number;
  breakdown: ScoreBreakdown;
}

function activeOrderCount(tailorId: string, orders: Order[]): number {
  return orders.filter((o) => o.tailorId === tailorId && (o.status === 'pending' || o.status === 'in_progress')).length;
}

export function scoreTailor(tailor: Tailor, ctx: MatchContext): ScoredTailor {
  const load = activeOrderCount(tailor.id, ctx.orders);

  // Step function: comfortably free vs starting to stack up vs busy.
  const availability = load === 0 ? 100 : load === 1 ? 75 : load === 2 ? 50 : 25;
  // Finer-grained continuous penalty per additional active order.
  const workload = Math.max(0, 100 - load * 15);

  const distance = ctx.customerArea && tailor.area === ctx.customerArea
    ? 100
    : ctx.customerCity && tailor.city === ctx.customerCity
      ? 55
      : 30;

  const rating = Math.max(0, Math.min(100, (tailor.rating / 5) * 100));
  const skillMatch = ctx.categorySlug && tailor.specialties.includes(ctx.categorySlug) ? 100 : 35;

  const breakdown: ScoreBreakdown = { availability, distance, rating, skillMatch, workload };
  const score =
    breakdown.availability * MATCH_WEIGHTS.availability +
    breakdown.distance * MATCH_WEIGHTS.distance +
    breakdown.rating * MATCH_WEIGHTS.rating +
    breakdown.skillMatch * MATCH_WEIGHTS.skillMatch +
    breakdown.workload * MATCH_WEIGHTS.workload;

  return { tailor, score, breakdown };
}

/** Picks the highest-scoring active tailor — the customer never chose one directly. */
export function assignTailor(tailors: Tailor[], ctx: MatchContext): Tailor | null {
  const active = tailors.filter((t) => t.status === 'active');
  if (active.length === 0) return null;
  const scored = active.map((t) => scoreTailor(t, ctx)).sort((a, b) => b.score - a.score);
  return scored[0].tailor;
}
