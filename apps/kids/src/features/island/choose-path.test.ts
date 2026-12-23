import { type CatalogIsland, islandPaths } from '@dreamylearn/lesson-schema';
import { buildCatalog } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import type { LessonProgress } from '../progress';
import { choosePath } from './choose-path';
import { islandAddress } from './island-address';

const english = buildCatalog().islands[0]!;
const island: CatalogIsland = {
  ...english,
  levels: [
    ...english.levels,
    {
      id: 'viet-l1',
      contentLanguage: 'vi',
      title: { en: 'Letters and marks', vi: 'Chữ cái và dấu thanh' },
      lessons: [{ lessonId: 'viet-letters-01', version: 1, title: { en: 'a', vi: 'a' } }],
    },
  ],
};
const paths = islandPaths(island);
const finished = (lessonId: string, completedAt: string): Record<string, LessonProgress> => ({
  [lessonId]: { childId: 'c', lessonId, bestStars: 3, completedAt, attempts: 1 },
});
const chosen = (asked: string | null, progress: Record<string, LessonProgress> = {}) =>
  choosePath(paths, asked, progress)?.levels.map((level) => level.id);

describe('choosePath', () => {
  it('starts with the first path', () => {
    expect(chosen(null)).toEqual(['lang-l1']);
    expect(chosen('fr')).toEqual(['lang-l1']);
  });

  it('goes on where the child played last', () => {
    const progress = {
      ...finished('lang-letters-01', '2026-12-20T00:00:00Z'),
      ...finished('viet-letters-01', '2026-12-21T00:00:00Z'),
      ...finished('math-count-01', '2026-12-22T00:00:00Z'),
    };
    expect(chosen(null, progress)).toEqual(['viet-l1']);
  });

  it('shows the path that was asked for', () => {
    expect(chosen('en', finished('viet-letters-01', '2026-12-21T00:00:00Z'))).toEqual(['lang-l1']);
    expect(chosen('vi')).toEqual(['viet-l1']);
  });
});

it('leads back to the path of the lesson', () => {
  expect(islandAddress({ island: 'language', contentLanguage: 'vi' })).toBe(
    '/island/language?path=vi',
  );
  expect(islandAddress({ island: 'math' })).toBe('/island/math');
});
