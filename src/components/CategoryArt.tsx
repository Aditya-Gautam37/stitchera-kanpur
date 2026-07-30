import ImageWithShimmer from './ImageWithShimmer';

const CATEGORY_IMAGES = [
  '/images/categories/stitching.png',
  '/images/categories/alteration.png',
  '/images/categories/ethnic-wear.png',
  '/images/categories/formal-office.png',
];

const CATEGORY_ALT = [
  'Tailor stitching navy fabric on a sewing machine',
  'Tailor marking and pinning a kurta alteration',
  'Tailor finishing an embroidered maroon lehenga',
  'Tailor checking the fit of a charcoal blazer',
];

export interface CategoryArtProps {
  tone: string;
  variant?: number;
  className?: string;
}

/** Editorial category photography used across the home and services cards. */
export default function CategoryArt({ variant = 0, className }: CategoryArtProps) {
  const index = ((variant % CATEGORY_IMAGES.length) + CATEGORY_IMAGES.length) % CATEGORY_IMAGES.length;

  return (
    <ImageWithShimmer
      src={CATEGORY_IMAGES[index]}
      alt={CATEGORY_ALT[index]}
      className={className}
    />
  );
}
