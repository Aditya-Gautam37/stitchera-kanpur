import { motion, useReducedMotion } from 'framer-motion';
import type { CSSProperties, ReactNode } from 'react';
import { DURATION, EASE, VIEWPORT_ONCE } from '../../lib/motion/tokens';

/**
 * Mask Reveal — a single block (an image, a panel, a standalone heading)
 * rises up from behind an overflow-hidden mask as a whole, rather than
 * simply fading in flat. Triggers once when scrolled into view.
 *
 * For headline/paragraph text that should reveal per line or per word, use
 * TextReveal instead — it applies this same mask technique per-segment.
 */
export default function MaskReveal({
  children,
  delay = 0,
  className = '',
  style,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className} style={style}>{children}</div>;
  }

  return (
    <div className={`reveal-mask ${className}`} style={style}>
      <motion.div
        className="reveal-mask-inner"
        initial={{ y: '100%', opacity: 0 }}
        whileInView={{ y: '0%', opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: DURATION.slower, delay: delay / 1000, ease: EASE.out }}
      >
        {children}
      </motion.div>
    </div>
  );
}
