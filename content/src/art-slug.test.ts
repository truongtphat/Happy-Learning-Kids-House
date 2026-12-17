import { describe, expect, it } from 'vitest';

import { artSlug } from './art-slug';

describe('artSlug', () => {
  it('slugs plain, spaced, hyphenated and capitalised labels', () => {
    expect(artSlug('Apple')).toBe('apple');
    expect(artSlug('ice cream')).toBe('ice-cream');
    expect(artSlug('Yo-yo')).toBe('yoyo');
    expect(artSlug('Ice Cream')).toBe('ice-cream');
  });

  it('returns empty for symbols only', () => {
    expect(artSlug('??')).toBe('');
  });
});
