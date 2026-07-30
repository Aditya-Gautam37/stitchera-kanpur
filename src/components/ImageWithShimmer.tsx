import type { CSSProperties } from 'react';
import { ImageOff } from 'lucide-react';
import { useImageLoaded } from '../lib/useImageLoaded';

export interface ImageWithShimmerProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  style?: CSSProperties;
  loading?: 'lazy' | 'eager';
}

/** An <img> that shows a shimmering skeleton placeholder — matching the
 *  aspect ratio reserved by the surrounding frame — until it actually
 *  finishes loading, then cross-fades in *and* sharpens from a soft blur
 *  (see .blur-reveal) rather than just popping in at full clarity. Falls
 *  back to a quiet "image unavailable" state on error instead of a
 *  broken-image icon. */
export default function ImageWithShimmer({
  src, alt, className = '', imgClassName = '', style, loading = 'lazy',
}: ImageWithShimmerProps) {
  const { loaded, errored, onLoad, onError } = useImageLoaded();

  return (
    <div className={`img-shimmer-frame ${className}`} style={style}>
      {!loaded && !errored && <span className="skeleton img-shimmer-placeholder" aria-hidden="true" />}
      {errored ? (
        <div className="img-shimmer-fallback" role="img" aria-label={alt}>
          <ImageOff size={20} />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          className={`img-shimmer-img blur-reveal ${imgClassName}` + (loaded ? ' loaded' : '')}
          loading={loading}
          decoding="async"
          onLoad={onLoad}
          onError={onError}
        />
      )}
    </div>
  );
}
