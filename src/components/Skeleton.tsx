import type { CSSProperties } from 'react';

export interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  radius?: string | number;
  className?: string;
  style?: CSSProperties;
}

/** A single shimmering placeholder block. Compose a few of these into the
 *  shape of the content that's loading (see ServiceCardSkeleton etc. in the
 *  pages that use it) rather than falling back to a generic spinner —
 *  reserves the right amount of space too, so nothing jumps once real
 *  content arrives. */
export default function Skeleton({ width, height = 16, radius = 8, className = '', style }: SkeletonProps) {
  return (
    <span
      className={`skeleton ${className}`}
      aria-hidden="true"
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}
