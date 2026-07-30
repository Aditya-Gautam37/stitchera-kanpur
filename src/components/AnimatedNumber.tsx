import { useEffect, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';
import { EASE } from '../lib/motion/tokens';

export interface AnimatedNumberProps {
  /** The settled numeric value to count up (or down) to. */
  value: number;
  /** Formats the in-flight interpolated value for display each frame. */
  format?: (n: number) => string;
  duration?: number;
}

/** Counts up from 0 (or the previous value) to the target on mount/change —
 *  a still, static number reads as a label; a brief count-up reads as real,
 *  live data. Snaps straight to the final value under reduced motion. */
export default function AnimatedNumber({ value, format = (n) => Math.round(n).toLocaleString('en-IN'), duration = 0.9 }: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(reduceMotion ? value : 0);

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: EASE.out,
      onUpdate: (v) => setDisplay(v),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduceMotion]);

  return <>{format(display)}</>;
}
