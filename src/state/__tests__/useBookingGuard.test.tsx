import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from '../AppContext';
import { useBookingGuard } from '../useBookingGuard';

// AppProvider reads its initial state from localStorage under this key (see
// AppContext.tsx's STORAGE_KEY) — seeding it directly is the simplest way to
// drive the real provider into a specific signed-in / booking-draft state
// without duplicating its action logic in the test.
const STORAGE_KEY = 'stitchera_state_v1';

function seedState(overrides: Record<string, unknown>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
}

function Guarded() {
  const ready = useBookingGuard('/booking/address');
  return ready ? <div>READY</div> : null;
}

function renderGuarded() {
  return render(
    <AppProvider>
      <MemoryRouter initialEntries={['/booking/address']}>
        <Routes>
          <Route path="/booking/address" element={<Guarded />} />
          <Route path="/signin" element={<div>SIGNIN PAGE</div>} />
          <Route path="/services" element={<div>SERVICES PAGE</div>} />
        </Routes>
      </MemoryRouter>
    </AppProvider>,
  );
}

describe('useBookingGuard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('redirects a signed-out visitor to /signin', () => {
    renderGuarded();
    expect(screen.getByText('SIGNIN PAGE')).toBeInTheDocument();
    expect(screen.queryByText('READY')).not.toBeInTheDocument();
  });

  it('redirects a signed-in customer with no service chosen yet to /services', () => {
    seedState({
      profile: { id: 'p1', name: 'Test', phone: '9876543210', role: 'customer', city: 'Kanpur', free_bookings_used: 0, subscription_plan: null, referral_code: null, created_at: '2026-01-01T00:00:00Z' },
      bookingDraft: { categorySlug: null },
    });
    renderGuarded();
    expect(screen.getByText('SERVICES PAGE')).toBeInTheDocument();
    expect(screen.queryByText('READY')).not.toBeInTheDocument();
  });

  it('renders the page once signed in with a service already chosen', () => {
    seedState({
      profile: { id: 'p1', name: 'Test', phone: '9876543210', role: 'customer', city: 'Kanpur', free_bookings_used: 0, subscription_plan: null, referral_code: null, created_at: '2026-01-01T00:00:00Z' },
      bookingDraft: { categorySlug: 'stitching' },
    });
    renderGuarded();
    expect(screen.getByText('READY')).toBeInTheDocument();
    expect(screen.queryByText('SIGNIN PAGE')).not.toBeInTheDocument();
    expect(screen.queryByText('SERVICES PAGE')).not.toBeInTheDocument();
  });
});
