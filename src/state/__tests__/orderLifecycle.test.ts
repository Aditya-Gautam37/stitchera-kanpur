import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { AppProvider } from '../AppContext';
import { useApp } from '../useApp';
import { computeQuote } from '../../lib/pricing';
import { ORDER_STAGES, statusForStage } from '../../lib/types';

// Exercises the same booked -> delivered pipeline verified manually in the
// admin dashboard (see STITCHERA-IMPROVEMENT-ROADMAP.md, "Verified
// Functionality Log"). Drives the real AppContext actions directly —
// placeOrder + advanceOrderStage — rather than rendering pages/routes, so
// this stays fast and immune to the animation/page-transition timing that
// makes full browser-automation walkthroughs of this same flow brittle.
describe('order lifecycle: booked -> delivered', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates an order via placeOrder and advances it through every stage in ORDER_STAGES', () => {
    const { result } = renderHook(() => useApp(), { wrapper: AppProvider });

    act(() => {
      result.current.register({ name: 'Test Customer', phone: '9876543210', role: 'customer', city: 'Kanpur' });
    });

    const quote = computeQuote({ serviceCharge: 350, distanceKm: 3 });
    let orderId = '';

    act(() => {
      const order = result.current.placeOrder({
        tailorId: 't1',
        tailorName: 'Anita Boutique',
        serviceName: 'Blouse stitching',
        quote,
        paymentMethod: 'online',
        fabricType: 'Cotton',
        quantity: 1,
        addressLine: '12 Mall Road, Civil Lines, Kanpur — 208001',
        pickupDate: '2026-08-01',
        pickupSlot: 'morning',
      });
      orderId = order.id;
    });

    let order = result.current.orders.find((o) => o.id === orderId)!;
    expect(order.stage).toBe('booked');
    expect(order.status).toBe('pending');
    expect(order.history).toEqual([{ label: 'Booking Created', at: expect.any(String) }]);

    // Walk every remaining stage in the real, shared ORDER_STAGES list —
    // if a stage is ever added/reordered there, this test walks it too.
    const stagesAfterBooked = ORDER_STAGES.slice(1);
    for (const stage of stagesAfterBooked) {
      act(() => {
        result.current.advanceOrderStage(orderId);
      });
      order = result.current.orders.find((o) => o.id === orderId)!;
      expect(order.stage).toBe(stage.key);
      expect(order.status).toBe(statusForStage(stage.key));
    }

    expect(order.stage).toBe('delivered');
    expect(order.status).toBe('completed');
    expect(order.history.map((h) => h.label)).toEqual([
      'Booking Created',
      ...stagesAfterBooked.map((s) => s.label),
    ]);
    expect(order.history).toHaveLength(ORDER_STAGES.length);

    // Advancing past the terminal stage is a no-op — the pipeline doesn't
    // invent an 11th stage or append a spurious history entry.
    act(() => {
      result.current.advanceOrderStage(orderId);
    });
    const final = result.current.orders.find((o) => o.id === orderId)!;
    expect(final.stage).toBe('delivered');
    expect(final.history).toHaveLength(ORDER_STAGES.length);
  });
});
