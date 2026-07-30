import { motion, useReducedMotion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { DURATION, EASE, VIEWPORT_ONCE } from '../../lib/motion/tokens';
import { useImageLoaded } from '../../lib/useImageLoaded';

const SETTLE_SCALE_FROM = 1.08;

export interface ImageRevealProps {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  imgClassName?: string;
  delay?: number;
}

/**
 * Image Reveal — the image rises up from behind an overflow-hidden mask
 * while simultaneously settling down from a slight scale, so it feels like
 * it's arriving rather than just appearing. Triggers once when scrolled
 * into view; skipped entirely under prefers-reduced-motion. Also stays
 * softly blurred (see .blur-reveal) until the photo has actually finished
 * loading, so a slow connection never reveals a half-loaded image.
 */
export default function ImageReveal({
  src,
  alt,
  className = '',
  style,
  imgClassName = '',
  delay = 0,
}: ImageRevealProps) {
  const reduceMotion = useReducedMotion();
  const { loaded, errored, onLoad, onError } = useImageLoaded();
  const shimmer = !loaded && !errored && (
    <span className="skeleton img-shimmer-placeholder" aria-hidden="true" />
  );

  const blurClass = 'blur-reveal' + (loaded ? ' loaded' : '');

  if (reduceMotion) {
    return (
      <div className={`reveal-mask ${className}`} style={style}>
        {shimmer}
        <img
          src={src}
          alt={alt}
          className={`${imgClassName} ${blurClass}`}
          loading="lazy"
          decoding="async"
          onLoad={onLoad}
          onError={onError}
        />
      </div>
    );
  }

  return (
    <div className={`reveal-mask ${className}`} style={style}>
      {shimmer}
      <motion.img
        src={src}
        alt={alt}
        className={`${imgClassName} ${blurClass}`}
        loading="lazy"
        decoding="async"
        onLoad={onLoad}
        onError={onError}
        initial={{ y: '8%', opacity: 0, scale: SETTLE_SCALE_FROM }}
        whileInView={{ y: '0%', opacity: 1, scale: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: DURATION.slower, delay: delay / 1000, ease: EASE.out }}
      />
    </div>
  );
}
