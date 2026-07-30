import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from '../../state/AppContext';
import BookingGarment from '../BookingGarment';

// See useBookingGuard.test.tsx for why the provider's state is seeded via localStorage.
const STORAGE_KEY = 'stitchera_state_v1';

function seedSignedInWithService() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    profile: { id: 'p1', name: 'Test', phone: '9876543210', role: 'customer', city: 'Kanpur', free_bookings_used: 0, subscription_plan: null, referral_code: null, created_at: '2026-01-01T00:00:00Z' },
    bookingDraft: { categorySlug: 'stitching', fabricType: '', quantity: 1, notes: '', measurementChoice: 'saved', measurements: {}, measurementsConsent: false, hasReferenceImage: false, paymentMethod: 'online' },
  }));
}

function renderPage() {
  return render(
    <AppProvider>
      <MemoryRouter initialEntries={['/booking/garment']}>
        <Routes>
          <Route path="/booking/garment" element={<BookingGarment />} />
          <Route path="/booking/review" element={<div>REVIEW PAGE</div>} />
        </Routes>
      </MemoryRouter>
    </AppProvider>,
  );
}

describe('BookingGarment continue-button gating', () => {
  beforeEach(() => {
    localStorage.clear();
    seedSignedInWithService();
  });

  it('disables Continue until a fabric type is entered', () => {
    renderPage();
    expect(screen.getByRole('button', { name: /continue/i })).toBeDisabled();
  });

  it('still disables Continue with a fabric type entered but measurement consent unchecked', () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText('Cotton, Silk, Linen…'), { target: { value: 'Cotton' } });
    expect(screen.getByRole('button', { name: /continue/i })).toBeDisabled();
  });

  it('enables Continue once a fabric type is entered and measurement consent is given', () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText('Cotton, Silk, Linen…'), { target: { value: 'Cotton' } });
    fireEvent.click(screen.getByRole('checkbox'));
    expect(screen.getByRole('button', { name: /continue/i })).toBeEnabled();
  });

  it('disables Continue again if the fabric type is cleared to whitespace only', () => {
    renderPage();
    const fabricInput = screen.getByPlaceholderText('Cotton, Silk, Linen…');
    fireEvent.change(fabricInput, { target: { value: 'Cotton' } });
    fireEvent.click(screen.getByRole('checkbox'));
    expect(screen.getByRole('button', { name: /continue/i })).toBeEnabled();
    fireEvent.change(fabricInput, { target: { value: '   ' } });
    expect(screen.getByRole('button', { name: /continue/i })).toBeDisabled();
  });

  it('proceeds to the review step once Continue is enabled and clicked', () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText('Cotton, Silk, Linen…'), { target: { value: 'Silk' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));
    expect(screen.getByText('REVIEW PAGE')).toBeInTheDocument();
  });
});
