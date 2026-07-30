import { describe, it, expect } from 'vitest';
import { scoreTailor, assignTailor, type MatchContext } from '../matching';
import type { Tailor, Order, Quote } from '../types';

function makeTailor(overrides: Partial<Tailor> = {}): Tailor {
  return {
    id: 't1', name: 'Test Tailor', shop: 'Test Shop', area: 'Civil Lines', city: 'Kanpur',
    rating: 4.5, reviews_count: 50, price_from: 300, specialties: ['stitching'],
    status: 'active', featured: false,
    ...overrides,
  };
}

const EMPTY_QUOTE: Quote = {
  serviceCharge: 0, handling: 0, surge: 0, delivery: 0, lines: [], total: 0,
  advancePct: 0, advanceDue: 0, distanceKm: 0, isSurgeWindow: false,
};

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'o1', customerId: 'c1', tailorId: 't1', tailorName: 'Test Tailor', serviceName: 'Kurta stitching',
    quote: EMPTY_QUOTE, paymentMethod: 'online', status: 'in_progress', stage: 'booked',
    history: [], reviewed: false, created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function ctx(overrides: Partial<MatchContext> = {}): MatchContext {
  return { categorySlug: 'stitching', orders: [], ...overrides };
}

describe('scoreTailor', () => {
  it('gives full availability/workload score to a tailor with no active orders', () => {
    const result = scoreTailor(makeTailor(), ctx());
    expect(result.breakdown.availability).toBe(100);
    expect(result.breakdown.workload).toBe(100);
  });

  it('lowers availability and workload as active orders stack up', () => {
    const busyOrders = [
      makeOrder({ id: 'o1', tailorId: 't1', status: 'in_progress' }),
      makeOrder({ id: 'o2', tailorId: 't1', status: 'pending' }),
    ];
    const result = scoreTailor(makeTailor(), ctx({ orders: busyOrders }));
    expect(result.breakdown.availability).toBe(50); // load === 2
    expect(result.breakdown.workload).toBe(70); // 100 - 2*15
  });

  it('ignores orders that are not pending/in_progress when counting load', () => {
    const doneOrders = [makeOrder({ id: 'o1', tailorId: 't1', status: 'completed' })];
    const result = scoreTailor(makeTailor(), ctx({ orders: doneOrders }));
    expect(result.breakdown.availability).toBe(100);
  });

  it('gives max distance score for an exact area match', () => {
    const result = scoreTailor(makeTailor({ area: 'Civil Lines' }), ctx({ customerArea: 'Civil Lines', customerCity: 'Kanpur' }));
    expect(result.breakdown.distance).toBe(100);
  });

  it('gives a mid distance score for a city-only match', () => {
    const result = scoreTailor(makeTailor({ area: 'Kakadeo', city: 'Kanpur' }), ctx({ customerArea: 'Civil Lines', customerCity: 'Kanpur' }));
    expect(result.breakdown.distance).toBe(55);
  });

  it('gives the lowest distance score with no area or city match', () => {
    const result = scoreTailor(makeTailor({ area: 'Kakadeo', city: 'Kanpur' }), ctx({ customerArea: 'Civil Lines', customerCity: 'Lucknow' }));
    expect(result.breakdown.distance).toBe(30);
  });

  it('converts a 0-5 rating to a 0-100 scale', () => {
    expect(scoreTailor(makeTailor({ rating: 5 }), ctx()).breakdown.rating).toBe(100);
    expect(scoreTailor(makeTailor({ rating: 0 }), ctx()).breakdown.rating).toBe(0);
    expect(scoreTailor(makeTailor({ rating: 2.5 }), ctx()).breakdown.rating).toBe(50);
  });

  it('rewards a specialty that matches the requested category', () => {
    const matching = scoreTailor(makeTailor({ specialties: ['stitching', 'ethnic'] }), ctx({ categorySlug: 'stitching' }));
    const nonMatching = scoreTailor(makeTailor({ specialties: ['formal'] }), ctx({ categorySlug: 'stitching' }));
    expect(matching.breakdown.skillMatch).toBe(100);
    expect(nonMatching.breakdown.skillMatch).toBe(35);
  });
});

describe('assignTailor', () => {
  it('returns null when there are no active tailors', () => {
    const suspended = makeTailor({ status: 'suspended' });
    expect(assignTailor([suspended], ctx())).toBeNull();
  });

  it('ignores pending/suspended tailors even if they would otherwise score highest', () => {
    const bestButSuspended = makeTailor({ id: 't1', rating: 5, area: 'Civil Lines', status: 'suspended' });
    const active = makeTailor({ id: 't2', rating: 3, area: 'Kakadeo', status: 'active' });
    const winner = assignTailor([bestButSuspended, active], ctx({ customerArea: 'Civil Lines' }));
    expect(winner?.id).toBe('t2');
  });

  it('picks the highest-scoring active tailor overall', () => {
    const weak = makeTailor({ id: 't1', rating: 2, specialties: ['formal'], area: 'Faraway' });
    const strong = makeTailor({ id: 't2', rating: 5, specialties: ['stitching'], area: 'Civil Lines' });
    const winner = assignTailor([weak, strong], ctx({ categorySlug: 'stitching', customerArea: 'Civil Lines' }));
    expect(winner?.id).toBe('t2');
  });

  it('prefers a free tailor over an equally-qualified but overloaded one', () => {
    const overloaded = makeTailor({ id: 't1', rating: 4.5 });
    const free = makeTailor({ id: 't2', rating: 4.5 });
    const orders = [
      makeOrder({ id: 'o1', tailorId: 't1', status: 'in_progress' }),
      makeOrder({ id: 'o2', tailorId: 't1', status: 'in_progress' }),
      makeOrder({ id: 'o3', tailorId: 't1', status: 'in_progress' }),
    ];
    const winner = assignTailor([overloaded, free], ctx({ orders }));
    expect(winner?.id).toBe('t2');
  });
});
