import { describe, expect, it } from 'vitest';

import { MAX_MEDIA_NAME_LENGTH, mediaName, suggestedName } from './media-name';

describe('mediaName', () => {
  it('falls back to the file name', () => {
    expect(mediaName({ name: 'Red apple', r2Key: 'media/image/1.png' })).toBe('Red apple');
    expect(mediaName({ name: null, r2Key: 'media/image/1.png' })).toBe('1.png');
  });
});

describe('suggestedName', () => {
  it('makes a readable name that the server accepts', () => {
    expect(suggestedName('ice-cream_big.v2.webp')).toBe('ice cream big.v2');
    expect(suggestedName(`${'a'.repeat(100)}.png`)).toHaveLength(MAX_MEDIA_NAME_LENGTH);
  });
});
