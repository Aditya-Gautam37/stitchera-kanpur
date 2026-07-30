import { createElement, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { DURATION, DELAY, EASE } from '../../lib/motion/tokens';

export interface TextRevealProps {
  /** `by="line"`: each string in the array is one masked line (or pass a
   *  single string for one line). `by="word"`: the text is split on spaces
   *  and each word gets its own mask. */
  text: string | string[];
  by?: 'line' | 'word';
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div';
  className?: string;
}

/**
 * Text Reveal — masked, staggered reveal for headlines and statement copy.
 * Each line/word rises up from behind an overflow-hidden mask rather than
 * fading in flat. Purely transform/opacity driven and skipped entirely
 * under prefers-reduced-motion, where the text is simply visible immediately.
 *
 * Runs on mount (not on scroll-into-view) — this is for above-the-fold
 * statements like a hero headline. For body copy further down the page,
 * <Reveal> or <MaskReveal> (viewport-triggered) are the right fit instead.
 */
export default function TextReveal({ text, by = 'line', as = 'h1', className }: TextRevealProps) {
  const ref = useRef<HTMLElement>(null);
  const segments = by === 'line'
    ? (Array.isArray(text) ? text : [text])
    : (Array.isArray(text) ? text.join(' ') : text).split(' ');
  const segmentsKey = segments.join('|');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const inners = el.querySelectorAll<HTMLElement>('.reveal-mask-inner');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      gsap.set(inners, { opacity: 1, y: '0%' });
      return;
    }

    const tween = gsap.fromTo(
      inners,
      { opacity: 0, y: '110%' },
      {
        opacity: 1, y: '0%', duration: DURATION.slower, ease: EASE.outNamed,
        stagger: by === 'word' ? DELAY.textStagger : DELAY.cardStagger,
        delay: DELAY.none + 0.15,
      },
    );
    return () => { tween.kill(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segmentsKey, by]);

  return createElement(
    as,
    { ref, className },
    segments.map((seg, i) => (
      createElement(
        'span',
        { key: i, className: 'reveal-mask-text', style: by === 'word' ? { display: 'inline-block' } : undefined },
        createElement(
          'span',
          { className: 'reveal-mask-inner', style: by === 'word' ? { display: 'inline-block' } : undefined },
          seg + (by === 'word' && i < segments.length - 1 ? ' ' : ''),
        ),
      )
    )),
  );
}
