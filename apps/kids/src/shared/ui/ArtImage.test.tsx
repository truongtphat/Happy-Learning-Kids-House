import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { WORLD_MAP_ART } from './art';
import { ArtImage } from './ArtImage';

describe('ArtImage', () => {
  it('offers avif and webp sizes', () => {
    const { container } = render(<ArtImage art={WORLD_MAP_ART} alt="Map" sizes="100vw" />);
    const avifSource = container.querySelector('source[type="image/avif"]');
    expect(avifSource?.getAttribute('srcset')).toContain('/art/world-map-v1-480.avif 480w');
    expect(avifSource?.getAttribute('srcset')).toContain('/art/world-map-v1-1600.avif 1600w');
  });

  it('has alt text and a stable size', () => {
    render(<ArtImage art={WORLD_MAP_ART} alt="Map" sizes="100vw" />);
    const image = screen.getByRole('img', { name: 'Map' });
    expect(image.getAttribute('width')).toBe('2688');
    expect(image.getAttribute('height')).toBe('1512');
  });

  it('is lazy unless priority', () => {
    const { rerender } = render(<ArtImage art={WORLD_MAP_ART} alt="Map" sizes="100vw" />);
    expect(screen.getByRole('img', { name: 'Map' }).getAttribute('loading')).toBe('lazy');
    rerender(<ArtImage art={WORLD_MAP_ART} alt="Map" sizes="100vw" priority />);
    expect(screen.getByRole('img', { name: 'Map' }).getAttribute('loading')).toBe('eager');
  });
});
