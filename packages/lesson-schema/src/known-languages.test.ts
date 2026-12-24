import { describe, expect, it } from 'vitest';

import { keepKnownFiles, keepKnownLevels } from './known-languages';
import { buildCatalog } from './testing/build-lesson-pack';
import { validateCatalog } from './validate';

const plain = { id: 'letters' };
const vietnamese = { id: 'viet', contentLanguage: 'vi' };
const french = { id: 'french', contentLanguage: 'fr' };
const catalog = (...levels: unknown[]) => ({
  schemaVersion: 1,
  islands: [{ id: 'language', status: 'live', levels }],
});

describe('keepKnownLevels', () => {
  it('leaves out a level in an unknown language and keeps the rest', () => {
    expect(keepKnownLevels(catalog(plain, french, vietnamese))).toEqual(catalog(plain, vietnamese));
  });

  it('closes an island that has no level left', () => {
    expect(keepKnownLevels(catalog(french))).toEqual({
      schemaVersion: 1,
      islands: [{ id: 'language', status: 'coming_soon', levels: [] }],
    });
  });

  it('does not repair other faults', () => {
    const faults = [catalog(), catalog({ contentLanguage: 7 }), catalog(null, 'text')];
    for (const fault of faults) expect(keepKnownLevels(fault)).toEqual(fault);
    expect(validateCatalog(keepKnownLevels(catalog())).ok).toBe(false);
  });

  it('keeps a complete catalog as it is', () => {
    expect(keepKnownLevels(buildCatalog())).toEqual(buildCatalog());
  });
});

describe('keepKnownFiles', () => {
  it('leaves out a sound in an unknown language', () => {
    const lesson = { path: 'lesson.json', kind: 'lesson' };
    const english = { path: 'a.webm', kind: 'audio', lang: 'en' };
    const files = [lesson, english, { path: 'b.webm', kind: 'audio', lang: 'fr' }];
    expect(keepKnownFiles({ version: 1, files })).toEqual({ version: 1, files: [lesson, english] });
  });
});

describe('both', () => {
  it.each([[null], [undefined], ['text'], [7], [[french]], [{ islands: 7, files: 'x' }]])(
    'pass %j through',
    (value) => {
      expect(keepKnownLevels(value)).toEqual(value);
      expect(keepKnownFiles(value)).toEqual(value);
    },
  );

  it('do not change the value they are given', () => {
    const value = { ...catalog(french), files: [{ lang: 'fr' }] };
    const before = structuredClone(value);
    keepKnownLevels(value);
    keepKnownFiles(value);
    expect(value).toEqual(before);
  });
});
