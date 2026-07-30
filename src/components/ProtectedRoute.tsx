import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../state/useApp';
import type { Role } from '../lib/types';

export interface ProtectedRouteProps {
  children: ReactNode;
  /** If omitted, any signed-in user may view this route. */
  allowedRoles?: Role[];
}

/** Route guard used by App.tsx for anything that shouldn't be reachable by
 *  URL alone (booking steps already have their own useBookingGuard; this is
 *  for /orders, /admin, /admin/analytics, and future role dashboards).
 *  Waits for authLoading to resolve before deciding anything, so a page
 *  refresh with a still-valid session never flashes a redirect to /signin
 *  before the session has had a chance to restore. */
export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { isSignedIn, authLoading, profile } = useApp();
  const location = useLocation();

  if (authLoading) {
    return (
      <main className="page center" aria-busy="true" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        <span className="muted" style={{ fontSize: 13 }}>Loading your session…</span>
      </main>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && profile && !allowedRoles.includes(profile.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
