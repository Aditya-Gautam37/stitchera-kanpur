import { useEffect, useState } from 'react';

/** Tracks browser connectivity via the standard online/offline window events.
 *  This reflects the device's network interface, not whether Supabase itself
 *  is reachable — good enough to tell a customer "you're offline" rather than
 *  leaving failed requests unexplained. */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return online;
}
