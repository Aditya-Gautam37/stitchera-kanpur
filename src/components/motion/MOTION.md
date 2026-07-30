# Motion system

Every animation in the app is built from the same three layers:

1. **`src/lib/motion/tokens.ts`** — raw constants. Durations, easings,
   delays, hover values. Nothing else in the app should hardcode a
   duration, easing curve, or delay — pull it from here (or the mirrored
   CSS custom properties in `index.css`'s `:root` for plain-CSS
   animations: `--motion-fast/base/slow/slower`, `--motion-ease-out`,
   `--motion-ease-in-out`).
2. **`src/lib/motion/variants.ts`** — Framer Motion `Variants` and preset
   objects built from those tokens (`entranceVariants`, `buttonHoverMotion`,
   `cardHoverMotion`, `overlayBackdrop`, `modalPanel`, `drawerPanel()`,
   `toastVariants`, `pageTransitionVariants`).
3. **`src/components/motion/*`** — the actual reusable components/hooks
   that consume the tokens and variants. Import everything from
   `src/components/motion` (the barrel in `index.ts`), or `Reveal` for
   entrances specifically.

Every component here respects `prefers-reduced-motion` — when it's set,
motion is skipped and content/state changes appear immediately rather than
animating. This is handled per-component (`useReducedMotion()` for Framer
components, a `matchMedia` check for GSAP-only ones) — never bypass it.

## Categories

| Category | Component | Notes |
|---|---|---|
| Entrance (fade up/left/right, scale) | `<Reveal variant="up\|left\|right\|scale">` | Triggers once, on scroll into view. |
| Mask Reveal | `<MaskReveal>` | A whole block rises from behind an overflow-hidden mask. Scroll-triggered, once. |
| Text Reveal | `<TextReveal text={...} by="line\|word">` | Same mask technique, per line/word. Runs on mount (for above-the-fold headlines), not on scroll. |
| Image Reveal | `<ImageReveal src={...} alt={...}>` | Mask reveal + scale-settle, for photography. Scroll-triggered, once. |
| Card Hover | `cardHoverMotion` (spread onto a `motion.div`) | Lift + shadow. |
| Button Hover | `buttonHoverMotion` (spread onto a `motion.button`/`motion(NavLink)`) | Scale on hover/tap. |
| Modal | `<Modal open onClose title>` | Centered dialog. Focus trap, Escape, backdrop click, scroll lock, portal-mounted. |
| Drawer | `<Drawer open onClose side="left\|right\|bottom">` | Same a11y baseline as Modal, slides from an edge. |
| Toast | `<ToastProvider>` once near the root, then `useToast().showToast({ message, variant, duration })` anywhere under it. |
| Loading | `<Loading label>` (`src/components/Loading.tsx`) | Plain CSS spinner, keyed to `--motion-slow`; slows (doesn't stop) under reduced motion since it's a functional indicator, not decoration. |
| Page Transition | `<PageTransition>` | Wired once, at the routing layer in `App.tsx` (`AnimatedLayout` + `AnimatePresence`) — pages don't use this directly. |

## Adding a new animation

Don't invent a new duration/easing/delay inline. Either an existing token
fits, or the token set is genuinely missing something — add it to
`tokens.ts` first, then build the variant/component on top of it, so the
next animation in the app can reuse it too.
