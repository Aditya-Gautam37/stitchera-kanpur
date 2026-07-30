import { motion, useReducedMotion } from 'framer-motion';
import type { CSSProperties, ReactNode } from 'react';
import { VIEWPORT_ONCE } from '../lib/motion/tokens';
import { entranceVariants, entranceTransition, type EntranceVariantName } from '../lib/motion/variants';

export type { EntranceVariantName };

/**
 * Entrance system — Fade Up (default) / Fade Left / Fade Right / Scale.
 * Animates a section into view the first time it crosses the viewport, then
 * never again. Respects prefers-reduced-motion — content simply appears.
 */
export default function Reveal({
  children,
  delay = 0,
  variant = 'up',
  className = '',
  style,
}: {
  children: ReactNode;
  delay?: number;
  variant?: EntranceVariantName;
  className?: string;
  style?: CSSProperties;
}) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className} style={style}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      style={style}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT_ONCE}
      variants={entranceVariants[variant]}
      transition={entranceTransition(variant, delay)}
    >
      {children}
    </motion.div>
  );
}
