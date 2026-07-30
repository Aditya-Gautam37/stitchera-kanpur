import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from './useApp';

/** Booking sub-steps (address/schedule/garment/review/payment) all need the same
 *  guard: signed in, and a service already chosen in the draft. Returns whether
 *  the page is clear to render — pages should bail out while this is false. */
export function useBookingGuard(currentPath: string): boolean {
  const { isSignedIn, bookingDraft } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isSignedIn) {
      navigate('/signin', { state: { from: currentPath }, replace: true });
      return;
    }
    if (!bookingDraft.categorySlug) {
      navigate('/services', { replace: true });
    }
  }, [isSignedIn, bookingDraft.categorySlug, currentPath, navigate]);

  return isSignedIn && Boolean(bookingDraft.categorySlug);
}
