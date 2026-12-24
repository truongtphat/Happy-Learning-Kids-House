import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { validateArtCorner } from '@dreamylearn/lesson-schema';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { MAX_COLORING_PICTURE_BYTES, readArtCorner, writeArtCorner } from './art-corner';

const ART_CORNER = {
  schemaVersion: 1,
  pictures: [{ id: 'fish', name: { en: 'Fish', vi: 'Cá' }, theme: 'sea', image: 'fish-1.webp' }],
  boxes: [{ id: 'bright', name: { en: 'Bright', vi: 'Rực rỡ' }, colors: ['#d8433b'] }],
  sizes: [12, 24],
};

describe('art corner content', () => {
  let contentDir: string;
  const picturePath = (name: string): string => join(contentDir, 'art-corner', 'pictures', name);

  beforeEach(() => {
    contentDir = mkdtempSync(join(tmpdir(), 'dl-art-'));
    mkdirSync(join(contentDir, 'art-corner', 'pictures'), { recursive: true });
    writeFileSync(join(contentDir, 'art-corner', 'art-corner.json'), JSON.stringify(ART_CORNER));
    writeFileSync(picturePath('fish-1.webp'), 'fish');
  });
  afterEach(() => rmSync(contentDir, { recursive: true, force: true }));

  it('copies the file and its pictures', () => {
    const outDir = join(contentDir, 'out');
    expect(writeArtCorner(contentDir, outDir)).toBe(2);
    const written = readFileSync(join(outDir, 'art-corner', 'art-corner.json'), 'utf8');
    expect(validateArtCorner(JSON.parse(written))).toEqual({ ok: true, value: ART_CORNER });
    expect(readFileSync(join(outDir, 'art-corner', 'fish-1.webp'), 'utf8')).toBe('fish');
  });

  it('refuses a missing picture', () => {
    rmSync(picturePath('fish-1.webp'));
    expect(() => readArtCorner(contentDir)).toThrow('missing picture fish-1.webp');
  });

  it('refuses a picture nobody uses', () => {
    writeFileSync(picturePath('cow-1.webp'), 'cow');
    expect(() => readArtCorner(contentDir)).toThrow('unused file cow-1.webp');
  });

  it('refuses a picture over 100 KB', () => {
    writeFileSync(picturePath('fish-1.webp'), Buffer.alloc(MAX_COLORING_PICTURE_BYTES + 1));
    expect(() => readArtCorner(contentDir)).toThrow('over 100 KB');
  });
});
