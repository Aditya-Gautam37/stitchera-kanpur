// ============================================================
// Stitchera — Framer Motion presets built from tokens.ts
// One place that turns the raw constants into ready-to-use `variants` /
// `whileHover` / `whileTap` objects, so every component reaches for the
// same preset instead of writing its own {opacity, y, transition} literal.
// ============================================================

import type { Variants } from 'framer-motion';
import { DURATION, EASE, SPRING, BUTTON_HOVER, CARD_HOVER } from './tokens';

/** The four Entrance directions — Fade Up / Fade Left / Fade Right / Scale.
 *  Distance/scale amounts are deliberately modest: this is a fit-and-finish
 *  business, not a motion showcase.
 *
 *  Deliberately state-only (no `transition` inside `visible`) — mixing a
 *  variant's own transition with a component-level `transition` prop is
 *  ambiguous about which one wins, and that ambiguity is exactly what
 *  caused a real animation bug earlier in this project. Reveal.tsx supplies
 *  the one transition that applies, via entranceTransition() below. */
export const ENTRANCE_DISTANCE = 22;
export const ENTRANCE_SCALE_FROM = 0.96;

export type EntranceVariantName = 'up' | 'left' | 'right' | 'scale' | 'none';

export const entranceVariants: Record<EntranceVariantName, Variants> = {
  up: {
    hidden: { opacity: 0, y: ENTRANCE_DISTANCE },
    visible: { opacity: 1, y: 0 },
  },
  left: {
    hidden: { opacity: 0, x: ENTRANCE_DISTANCE },
    visible: { opacity: 1, x: 0 },
  },
  right: {
    hidden: { opacity: 0, x: -ENTRANCE_DISTANCE },
    visible: { opacity: 1, x: 0 },
  },
  scale: {
    hidden: { opacity: 0, scale: ENTRANCE_SCALE_FROM },
    visible: { opacity: 1, scale: 1 },
  },
  none: {
    hidden: { opacity: 1, y: 0, x: 0, scale: 1 },
    visible: { opacity: 1, y: 0, x: 0, scale: 1 },
  },
};

/** The single transition to pair with whichever entranceVariants[name] is
 *  in use — scale gets the slightly longer `slower` duration since it reads
 *  best a touch more deliberate than a directional slide. */
export function entranceTransition(name: EntranceVariantName, delayMs = 0) {
  return {
    duration: name === 'scale' ? DURATION.slower : DURATION.slow,
    delay: delayMs / 1000,
    ease: EASE.out,
  };
}

/** Button Hover — spring-based so it feels responsive to touch, not eased. */
export const buttonHoverMotion = {
  whileHover: { scale: BUTTON_HOVER.scaleHover },
  whileTap: { scale: BUTTON_HOVER.scaleTap },
  transition: SPRING.hover,
};

/** Card Hover, as a Framer preset — for the rare card that's a motion.div
 *  rather than a plain CSS `.card-hover` element. Keep the numbers identical
 *  to the CSS version (tokens.ts CARD_HOVER) so both read as the same
 *  animation regardless of which mechanism renders it. */
export const cardHoverMotion = {
  whileHover: { y: CARD_HOVER.liftPx, boxShadow: CARD_HOVER.shadow },
  transition: { duration: DURATION.slow, ease: EASE.out },
};

/** Overlay open/close — Modal, Drawer. Backdrop is a plain fade; the panel
 *  itself gets the directional motion appropriate to that overlay type. */
export const overlayBackdrop: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: DURATION.fast, ease: EASE.inOut } },
  exit: { opacity: 0, transition: { duration: DURATION.fast, ease: EASE.inOut } },
};

export const modalPanel: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 12 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: DURATION.base, ease: EASE.out } },
  exit: { opacity: 0, scale: 0.98, y: 8, transition: { duration: DURATION.fast, ease: EASE.inOut } },
};

export function drawerPanel(side: 'left' | 'right' | 'bottom'): Variants {
  const offAxis = side === 'left' ? { x: '-100%' } : side === 'right' ? { x: '100%' } : { y: '100%' };
  const onAxis = side === 'bottom' ? { y: 0 } : { x: 0 };
  return {
    hidden: { ...offAxis },
    visible: { ...onAxis, transition: { duration: DURATION.base, ease: EASE.inOut } },
    exit: { ...offAxis, transition: { duration: DURATION.fast, ease: EASE.inOut } },
  };
}

/** Toast — slides in from the top of its stack position and fades, exits
 *  the same way in reverse. */
export const toastVariants: Variants = {
  hidden: { opacity: 0, y: -12, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: DURATION.base, ease: EASE.out } },
  exit: { opacity: 0, scale: 0.98, transition: { duration: DURATION.fast, ease: EASE.inOut } },
};

/** Page Transition — a restrained cross-fade with a small rise, not a slide
 *  or a wipe. Cinematic scroll narratives live within a page; navigating
 *  between pages should feel quick and quiet. */
export const pageTransitionVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE.out } },
  exit: { opacity: 0, y: -8, transition: { duration: DURATION.fast, ease: EASE.inOut } },
};
