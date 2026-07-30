import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DURATION, EASE } from '../lib/motion/tokens';

gsap.registerPlugin(ScrollTrigger);

// Deliberately larger than Reveal's card-level ENTRANCE_DISTANCE (22px) —
// a chapter opening should feel a touch more pronounced than a card sliding
// into a grid.
const CHAPTER_DISTANCE = 34;

/** Marks the opening statement of a scroll "chapter" — fires once, naturally,
 *  as it crosses into the lower part of the viewport (no scrub, no pin).
 *  This is the macro-level narrative beat; individual cards within a section
 *  still use <Reveal> for their own staggered micro-reveals. */
export default function ChapterReveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    gsap.set(el, { opacity: 0, y: CHAPTER_DISTANCE });
    const tween = gsap.to(el, {
      opacity: 1, y: 0, duration: DURATION.slow, ease: EASE.outNamed,
      scrollTrigger: { trigger: el, start: 'top 82%', toggleActions: 'play none none none' },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return <div ref={ref} className={className}>{children}</div>;
}
