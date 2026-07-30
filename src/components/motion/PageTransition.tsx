import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { pageTransitionVariants } from '../../lib/motion/variants';

/**
 * Page Transition — wraps a route's content so it fades/settles in and
 * out on navigation instead of snapping. Used once, at the routing layer
 * (see App.tsx's AnimatedLayout) — individual pages don't need to import
 * this themselves.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <>{children}</>;
  }

  return (
    <motion.div initial="initial" animate="animate" exit="exit" variants={pageTransitionVariants}>
      {children}
    </motion.div>
  );
}
