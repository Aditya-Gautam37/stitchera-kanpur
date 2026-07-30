import { useState } from 'react';

export interface ImageLoadState {
  loaded: boolean;
  errored: boolean;
  onLoad: () => void;
  onError: () => void;
}

/** Tracks whether an <img> has actually finished loading (or failed) — so a
 *  shimmer placeholder can be shown until the real bytes are in, rather than
 *  assuming the image is ready the instant its JSX mounts. */
export function useImageLoaded(): ImageLoadState {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  return {
    loaded,
    errored,
    onLoad: () => setLoaded(true),
    onError: () => setErrored(true),
  };
}
