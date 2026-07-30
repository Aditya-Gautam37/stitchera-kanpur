import { describe, it, expect, vi, afterEach } from 'vitest';
import { friendlyDate, estimatedDeliveryIso } from '../dates';

describe('friendlyDate', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns an em dash for a missing date', () => {
    expect(friendlyDate(undefined)).toBe('—');
    expect(friendlyDate(null)).toBe('—');
  });

  it('labels today as "Today"', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-10T15:00:00'));
    expect(friendlyDate('2026-03-10')).toBe('Today');
  });

  it('labels tomorrow as "Tomorrow"', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-10T15:00:00'));
    expect(friendlyDate('2026-03-11')).toBe('Tomorrow');
  });

  it('labels a day 2-6 days out with its weekday name', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-10T15:00:00')); // a Tuesday
    const result = friendlyDate('2026-03-13'); // Friday, 3 days out
    expect(result).not.toBe('Today');
    expect(result).not.toBe('Tomorrow');
    expect(result).toMatch(/Friday/);
  });

  it('falls back to a full date 7+ days out', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-10T15:00:00'));
    const result = friendlyDate('2026-03-20');
    expect(result).toContain('2026');
  });
});

describe('estimatedDeliveryIso', () => {
  it('returns null with no pickup date', () => {
    expect(estimatedDeliveryIso(undefined)).toBeNull();
    expect(estimatedDeliveryIso(null)).toBeNull();
  });

  it('adds the default 5-day lead time', () => {
    expect(estimatedDeliveryIso('2026-01-01')).toBe('2026-01-06');
  });

  it('honors a custom lead time', () => {
    expect(estimatedDeliveryIso('2026-01-01', 2)).toBe('2026-01-03');
  });

  it('rolls over month boundaries correctly', () => {
    expect(estimatedDeliveryIso('2026-01-30', 5)).toBe('2026-02-04');
  });
});
