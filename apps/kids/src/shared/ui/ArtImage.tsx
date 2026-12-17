import { ART_WIDTHS, type ArtAsset } from './art';

export type ArtImageProps = {
  art: ArtAsset;
  alt: string; // '' for decorative art
  sizes: string; // e.g. '(min-width: 768px) 60vw, 100vw'
  className?: string;
  priority?: boolean; // first-screen art loads eagerly
};

function srcSet(name: string, format: 'avif' | 'webp'): string {
  return ART_WIDTHS.map((width) => `/art/${name}-${width}.${format} ${width}w`).join(', ');
}

export function ArtImage({ art, alt, sizes, className = '', priority = false }: ArtImageProps) {
  return (
    <picture>
      <source type="image/avif" srcSet={srcSet(art.name, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(art.name, 'webp')} sizes={sizes} />
      <img
        src={`/art/${art.name}-960.webp`}
        alt={alt}
        width={art.width}
        height={art.height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={`bg-surface-muted ${className}`}
      />
    </picture>
  );
}
