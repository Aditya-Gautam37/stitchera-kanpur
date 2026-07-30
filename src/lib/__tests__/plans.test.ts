import { describe, it, expect } from 'vitest';
import { bookingsRemainingFree, needsSubscription, FREE_BOOKINGS } from '../plans';
import type { Profile } from '../types';

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: 'p1', name: 'Test User', email: 'test@example.com', phone: '9876543210', role: 'customer', city: 'Kanpur',
    member_id: 'CUS-000001', free_bookings_used: 0, subscription_plan: null, referral_code: null, created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('bookingsRemainingFree', () => {
  it('gives a signed-out visitor the full free allowance', () => {
    expect(bookingsRemainingFree(null)).toBe(FREE_BOOKINGS);
  });

  it('subtracts bookings already used', () => {
    expect(bookingsRemainingFree(makeProfile({ free_bookings_used: 1 }))).toBe(FREE_BOOKINGS - 1);
  });

  it('never goes below zero once all free bookings are used', () => {
    expect(bookingsRemainingFree(makeProfile({ free_bookings_used: FREE_BOOKINGS }))).toBe(0);
    expect(bookingsRemainingFree(makeProfile({ free_bookings_used: FREE_BOOKINGS + 5 }))).toBe(0);
  });
});

describe('needsSubscription', () => {
  it('is false for a signed-out visitor', () => {
    expect(needsSubscription(null)).toBe(false);
  });

  it('is false while free bookings remain', () => {
    expect(needsSubscription(makeProfile({ free_bookings_used: FREE_BOOKINGS - 1 }))).toBe(false);
  });

  it('is true once free bookings are exhausted and there is no active plan', () => {
    expect(needsSubscription(makeProfile({ free_bookings_used: FREE_BOOKINGS, subscription_plan: null }))).toBe(true);
  });

  it('is false once free bookings are exhausted but an active plan covers it', () => {
    expect(needsSubscription(makeProfile({ free_bookings_used: FREE_BOOKINGS, subscription_plan: 'Ustad' }))).toBe(false);
  });
});
