import { describe, it, expect } from 'vitest';
import {
  isSurgeWindow, advancePct, deliveryCharge, computeQuote, rupees,
  computeCommission, HANDLING_FLAT, SURGE_FLAT, DELIVERY_PER_KM,
  TAILOR_SHARE_PCT, CITY_OFFICE_SHARE_PCT, PLATFORM_COMMISSION_PCT,
} from '../pricing';

describe('isSurgeWindow', () => {
  it('is true at 9 PM and later', () => {
    expect(isSurgeWindow(new Date('2026-01-01T21:00:00'))).toBe(true);
    expect(isSurgeWindow(new Date('2026-01-01T23:59:00'))).toBe(true);
  });
  it('is true before 7 AM', () => {
    expect(isSurgeWindow(new Date('2026-01-01T00:00:00'))).toBe(true);
    expect(isSurgeWindow(new Date('2026-01-01T06:59:00'))).toBe(true);
  });
  it('is false during the day', () => {
    expect(isSurgeWindow(new Date('2026-01-01T07:00:00'))).toBe(false);
    expect(isSurgeWindow(new Date('2026-01-01T12:00:00'))).toBe(false);
    expect(isSurgeWindow(new Date('2026-01-01T20:59:00'))).toBe(false);
  });
});

describe('advancePct', () => {
  it('is 0 below the ₹150 tier', () => {
    expect(advancePct(0)).toBe(0);
    expect(advancePct(149)).toBe(0);
  });
  it('is 15% from ₹150 up to (not including) ₹500', () => {
    expect(advancePct(150)).toBe(0.15);
    expect(advancePct(499)).toBe(0.15);
  });
  it('is 30% at ₹500 and above', () => {
    expect(advancePct(500)).toBe(0.3);
    expect(advancePct(5000)).toBe(0.3);
  });
});

describe('deliveryCharge', () => {
  it('multiplies distance by the flat per-km rate', () => {
    expect(deliveryCharge(3)).toBe(3 * DELIVERY_PER_KM);
  });
  it('rounds to the nearest rupee', () => {
    expect(deliveryCharge(3.4)).toBe(Math.round(3.4 * DELIVERY_PER_KM));
  });
  it('never goes negative for a negative distance', () => {
    expect(deliveryCharge(-5)).toBe(0);
  });
});

describe('computeQuote', () => {
  it('excludes the surge line entirely outside the surge window', () => {
    const quote = computeQuote({ serviceCharge: 400, distanceKm: 3, now: new Date('2026-01-01T12:00:00') });
    expect(quote.isSurgeWindow).toBe(false);
    expect(quote.surge).toBe(0);
    expect(quote.lines.find((l) => l.key === 'surge')).toBeUndefined();
  });

  it('includes the surge line during the surge window', () => {
    const quote = computeQuote({ serviceCharge: 400, distanceKm: 3, now: new Date('2026-01-01T22:00:00') });
    expect(quote.isSurgeWindow).toBe(true);
    expect(quote.surge).toBe(SURGE_FLAT);
    expect(quote.lines.find((l) => l.key === 'surge')?.amount).toBe(SURGE_FLAT);
  });

  it('totals every line correctly', () => {
    const quote = computeQuote({ serviceCharge: 1000, distanceKm: 4, now: new Date('2026-01-01T12:00:00') });
    const expectedTotal = 1000 + HANDLING_FLAT + deliveryCharge(4);
    expect(quote.total).toBe(expectedTotal);
  });

  it('advance due is the service-charge deposit plus handling and surge, but never the delivery charge', () => {
    const quote = computeQuote({ serviceCharge: 1000, distanceKm: 10, now: new Date('2026-01-01T22:00:00') });
    // 1000 is >= 500, so 30% advance
    const expected = Math.round(1000 * 0.3) + HANDLING_FLAT + SURGE_FLAT;
    expect(quote.advanceDue).toBe(expected);
    expect(quote.advanceDue).toBeLessThan(quote.total);
  });

  it('below the ₹150 tier, advance due is only the flat fees — no service deposit', () => {
    const quote = computeQuote({ serviceCharge: 100, distanceKm: 2, now: new Date('2026-01-01T12:00:00') });
    expect(quote.advancePct).toBe(0);
    expect(quote.advanceDue).toBe(HANDLING_FLAT);
  });

  it('routes the service line to the tailor and handling/surge to the company', () => {
    const quote = computeQuote({ serviceCharge: 500, distanceKm: 3, now: new Date('2026-01-01T22:00:00') });
    expect(quote.lines.find((l) => l.key === 'service')?.route).toBe('tailor');
    expect(quote.lines.find((l) => l.key === 'handling')?.route).toBe('company');
    expect(quote.lines.find((l) => l.key === 'surge')?.route).toBe('company');
    expect(quote.lines.find((l) => l.key === 'delivery')?.route).toBe('delivery');
  });
});

describe('rupees', () => {
  it('formats with the ₹ symbol and Indian digit grouping', () => {
    expect(rupees(1000)).toBe('₹1,000');
    expect(rupees(100)).toBe('₹100');
    expect(rupees(0)).toBe('₹0');
  });
});

describe('computeCommission', () => {
  it('splits the service charge into tailor/platform/city shares that sum to the original amount', () => {
    const split = computeCommission(1000);
    expect(split.tailorEarning + split.platformCommission + split.cityOfficeShare).toBe(1000);
  });

  it('gives the tailor the largest share', () => {
    const split = computeCommission(1000);
    expect(split.tailorEarning).toBeGreaterThan(split.platformCommission);
    expect(split.tailorEarning).toBeGreaterThan(split.cityOfficeShare);
  });

  it('matches the documented percentages at a round amount', () => {
    const split = computeCommission(1000);
    expect(split.cityOfficeShare).toBe(Math.round(1000 * CITY_OFFICE_SHARE_PCT));
    expect(split.platformCommission).toBe(Math.round(1000 * PLATFORM_COMMISSION_PCT));
    expect(split.tailorEarning).toBe(1000 - split.cityOfficeShare - split.platformCommission);
  });

  it('still sums exactly on an amount that does not divide evenly (rounding-safe)', () => {
    const split = computeCommission(999);
    expect(split.tailorEarning + split.platformCommission + split.cityOfficeShare).toBe(999);
  });

  it('the three percentages add up to 100%', () => {
    expect(TAILOR_SHARE_PCT + PLATFORM_COMMISSION_PCT + CITY_OFFICE_SHARE_PCT).toBeCloseTo(1);
  });
});
