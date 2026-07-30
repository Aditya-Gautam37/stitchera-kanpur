import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from '../../state/AppContext';
import BookingAddress from '../BookingAddress';

// See useBookingGuard.test.tsx — AppProvider loads its initial state from
// this localStorage key, which is the simplest way to drive the real
// provider into a signed-in, service-already-chosen state for this test.
const STORAGE_KEY = 'stitchera_state_v1';

function seedSignedInWithService() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    profile: { id: 'p1', name: 'Test', phone: '9876543210', role: 'customer', city: 'Kanpur', free_bookings_used: 0, subscription_plan: null, referral_code: null, created_at: '2026-01-01T00:00:00Z' },
    bookingDraft: { categorySlug: 'stitching' },
    addresses: [],
  }));
}

function renderPage() {
  return render(
    <AppProvider>
      <MemoryRouter initialEntries={['/booking/address']}>
        <Routes>
          <Route path="/booking/address" element={<BookingAddress />} />
          <Route path="/booking/schedule" element={<div>SCHEDULE PAGE</div>} />
        </Routes>
      </MemoryRouter>
    </AppProvider>,
  );
}

describe('BookingAddress form validation', () => {
  beforeEach(() => {
    localStorage.clear();
    seedSignedInWithService();
  });

  it('rejects a submission with blank required fields and does not navigate away', () => {
    const { container } = renderPage();
    const form = container.querySelector('form')!;

    // fireEvent.submit dispatches the submit event directly, bypassing the
    // browser's native "required" constraint validation — this is what lets
    // the test exercise the app's own JS-level validation in saveAddress().
    fireEvent.submit(form);

    expect(screen.getByText('Fill in the required fields')).toBeInTheDocument();
    expect(screen.queryByText('SCHEDULE PAGE')).not.toBeInTheDocument();
  });

  it('rejects whitespace-only input the same as empty input', () => {
    const { container } = renderPage();
    const form = container.querySelector('form')!;
    const inputs = form.querySelectorAll('input');
    const [, line1, area, , pincode] = inputs;

    fireEvent.change(line1, { target: { value: '   ' } });
    fireEvent.change(area, { target: { value: '   ' } });
    fireEvent.change(pincode, { target: { value: '   ' } });
    fireEvent.submit(form);

    expect(screen.getByText('Fill in the required fields')).toBeInTheDocument();
    expect(screen.queryByText('SCHEDULE PAGE')).not.toBeInTheDocument();
  });

  it('saves the address and proceeds to the schedule step once all required fields are filled', () => {
    const { container } = renderPage();
    const form = container.querySelector('form')!;
    const inputs = form.querySelectorAll('input');
    const [, line1, area, city, pincode] = inputs;

    fireEvent.change(line1, { target: { value: '12 Mall Road' } });
    fireEvent.change(area, { target: { value: 'Civil Lines' } });
    fireEvent.change(city, { target: { value: 'Kanpur' } });
    fireEvent.change(pincode, { target: { value: '208001' } });
    fireEvent.submit(form);

    expect(screen.getByText('SCHEDULE PAGE')).toBeInTheDocument();
  });
});
