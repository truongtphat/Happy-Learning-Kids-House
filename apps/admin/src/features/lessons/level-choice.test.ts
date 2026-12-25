import { describe, expect, it } from 'vitest';

import type { StaffLevel } from './lessons-api';
import { groupByIsland, languagesWithLevels, levelsFor } from './level-choice';

function level(id: string, islandSlug: string, contentLanguage: string | null = null): StaffLevel {
  const text = { en: id, vi: id };
  return { id, islandId: islandSlug, islandSlug, islandName: text, title: text, contentLanguage };
}

const levels = [
  level('words', 'language'),
  level('chu-cai', 'language', 'vi'),
  level('counting', 'math'),
  level('adding', 'math'),
];
const ids = (found: StaffLevel[]) => found.map(({ id }) => id);

describe('level choice', () => {
  it('offers a subject the levels without a language, outside Language Island', () => {
    expect(ids(levelsFor(levels, 'subject'))).toEqual(['counting', 'adding']);
  });

  it('offers English the levels of Language Island that name no language', () => {
    expect(ids(levelsFor(levels, 'en'))).toEqual(['words']);
  });

  it('offers Vietnamese its own levels', () => {
    expect(ids(levelsFor(levels, 'vi'))).toEqual(['chu-cai']);
  });

  it('leaves out a language without a level', () => {
    expect(languagesWithLevels(levels)).toEqual(['en', 'vi']);
    expect(languagesWithLevels([level('counting', 'math')])).toEqual([]);
    expect(levelsFor([], 'subject')).toEqual([]);
  });

  it('groups the levels by island', () => {
    expect(groupByIsland(levels).map(ids)).toEqual([
      ['words', 'chu-cai'],
      ['counting', 'adding'],
    ]);
  });
});
