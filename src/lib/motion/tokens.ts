// ============================================================
// Stitchera — motion system, source of truth
//
// Every animation in the app is one of 16 named categories:
//   Entrance:  Fade Up · Fade Left · Fade Right · Scale
//   Reveal:    Mask Reveal · Text Reveal · Image Reveal
//   Feedback:  Card Hover · Button Hover
//   Overlay:   Modal · Drawer · Toast
//   System:    Loading · Page Transition
//
// Every one of them is built from the constants below — no component
// should hardcode its own duration/easing/delay. If a new animation needs
// a value that isn't here, add it here first, then use it, so the whole
// app keeps moving as one system instead of accumulating one-off numbers.
//
// Durations are in seconds (Framer Motion / GSAP both take seconds).
// index.css mirrors these as ms-based custom properties for plain CSS
// transitions (.btn, .card-hover, .input:focus etc.) — keep the two in
// sync if you change a value here.
// ============================================================

export const DURATION = {
  /** Micro-interactions: button/card hover, toast slide, tiny state flips. */
  fast: 0.2,
  /** The default for most entrances and overlay open/close transitions. */
  base: 0.4,
  /** Section-level reveals (ChapterReveal, craft stats). */
  slow: 0.7,
  /** Hero-scale moments: headline masks, hero visual entrance. */
  slower: 1.0,
} as const;

export const EASE = {
  /** Calm, confident deceleration — no bounce, no overshoot. Default for
   *  every one-directional entrance (fade up/left/right/scale, reveals). */
  out: [0.16, 1, 0.3, 1],
  /** Symmetric ease for things that move in AND out along the same path —
   *  modals, drawers, toasts. */
  inOut: [0.65, 0, 0.35, 1],
  /** GSAP string equivalent of `out`, for contexts (like text masks) that
   *  read named eases more naturally than a cubic-bezier array. */
  outNamed: 'expo.out',
} as const;

/** Spring physics for anything the user directly touches — hover and tap
 *  should feel responsive, not eased, so these intentionally don't use
 *  DURATION/EASE at all. */
export const SPRING = {
  hover: { type: 'spring', stiffness: 340, damping: 22 },
  tap: { type: 'spring', stiffness: 500, damping: 30 },
} as const;

export const DELAY = {
  none: 0,
  /** Word-by-word / line-by-line text reveal stagger. */
  textStagger: 0.06,
  /** Grid card reveal stagger (categories, tailors, testimonials). */
  cardStagger: 0.09,
  /** Hero copy stagger (eyebrow -> subhead -> CTAs). */
  heroStagger: 0.12,
  heroStart: 0.15,
} as const;

/** Card Hover recipe — used both as the Framer Motion preset (variants.ts)
 *  and to keep the plain-CSS `.card-hover` class visually identical. */
export const CARD_HOVER = {
  liftPx: -3,
  shadow: '0 16px 34px rgba(46,42,99,0.10)',
} as const;

/** Button Hover recipe. */
export const BUTTON_HOVER = {
  scaleHover: 1.03,
  scaleTap: 0.97,
} as const;

/** Viewport threshold used by every "animate once when scrolled into view"
 *  primitive (Reveal, MaskReveal, TextReveal's whileInView-based siblings). */
export const VIEWPORT_ONCE = { once: true, amount: 0.15 } as const;
