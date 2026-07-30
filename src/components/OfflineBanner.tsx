import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../lib/useOnlineStatus';
import { DURATION, EASE } from '../lib/motion/tokens';

/** Persistent, unmissable-but-quiet banner shown whenever the browser loses
 *  its network connection — mounted once near the root so it's visible no
 *  matter what page the customer is on. Nothing in this app currently
 *  surfaces a network failure otherwise (see api.ts's silent fallback), so
 *  this is the one place that tells the customer their connection dropped. */
export default function OfflineBanner() {
  const online = useOnlineStatus();
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {!online && (
        <motion.div
          className="offline-banner"
          role="status"
          aria-live="polite"
          initial={reduceMotion ? false : { y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduceMotion ? undefined : { y: -40, opacity: 0 }}
          transition={{ duration: DURATION.base, ease: EASE.out }}
        >
          <WifiOff size={14} />
          You're offline — some actions won't go through until your connection is back.
        </motion.div>
      )}
    </AnimatePresence>
  );
}
