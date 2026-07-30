import type Lenis from 'lenis';

let lenisInstance: Lenis | null = null;

export function setLenis(instance: Lenis | null) {
  lenisInstance = instance;
}

/** The active Lenis instance, if smooth scroll is running — null when the user
 *  has prefers-reduced-motion on and the app is using native scroll instead.
 *  Used by ScrollToTop so route changes jump correctly either way. */
export function getLenis(): Lenis | null {
  return lenisInstance;
}
