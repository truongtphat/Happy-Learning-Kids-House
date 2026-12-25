import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { type ArtCorner, artCornerSchema } from './art-corner';
import published from './published-art-corner.example.json';
import { validateArtCorner } from './validate';

const file = new URL('../../../content/art-corner/art-corner.json', import.meta.url);
const shipped = artCornerSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
const picture = shipped.pictures[0]!;
const box = shipped.boxes[0]!;

const isValid = (change: Partial<Record<keyof ArtCorner, unknown>>): boolean =>
  validateArtCorner({ ...shipped, ...change }).ok;

const copies = <T extends object>(entry: T, count: number): T[] =>
  Array.from({ length: count }, (_, index) => ({ ...entry, id: `copy-${index}` }));

describe('art corner', () => {
  it('accepts the shipped file, with every name in both languages', () => {
    expect(validateArtCorner(shipped)).toEqual({ ok: true, value: shipped });
    for (const { name } of [...shipped.pictures, ...shipped.boxes]) expect(name.vi).toBeTruthy();
  });

  // The API writes the same example in ArtCornerRulesTests.
  it('accepts what the Studio publishes', () => {
    expect(validateArtCorner(published)).toEqual({ ok: true, value: published });
  });

  it('accepts no pictures, because the blank page is always there', () => {
    expect(isValid({ pictures: [] })).toBe(true);
  });

  it.each([
    ['13 colors', { boxes: [{ ...box, colors: Array(13).fill('#d8433b') }] }],
    ['a box without colors', { boxes: [{ ...box, colors: [] }] }],
    ['7 boxes', { boxes: copies(box, 7) }],
    ['no box', { boxes: [] }],
    ['two boxes with one id', { boxes: [box, box] }],
    ['a color by name', { boxes: [{ ...box, colors: ['red'] }] }],
    ['falling sizes', { sizes: [24, 12] }],
    ['equal sizes', { sizes: [24, 24] }],
    ['one size', { sizes: [24] }],
    ['a size over 180', { sizes: [24, 181] }],
    ['61 pictures', { pictures: copies(picture, 61) }],
    ['two pictures with one id', { pictures: [picture, picture] }],
    ['an unknown theme', { pictures: [{ ...picture, theme: 'cars' }] }],
  ])('refuses %s', (_name, change) => {
    expect(isValid(change)).toBe(false);
  });

  it.each(['../a.webp', 'art/a.webp', 'https://example.com/a.webp', 'a.svg', 'a.jpg', ''])(
    'refuses the picture file "%s"',
    (image) => {
      expect(isValid({ pictures: [{ ...picture, image }] })).toBe(false);
    },
  );
});
