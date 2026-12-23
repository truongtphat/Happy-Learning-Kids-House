import { describe, expect, it } from 'vitest';

import {
  findIsland,
  findLesson,
  firstUnfinishedLesson,
  islandLessons,
  islandPaths,
  liveIslandIds,
  nextLessons,
} from './catalog-queries';
import { buildCatalog } from './testing/build-catalog';

describe('catalog queries', () => {
  it('finds an island', () => {
    const catalog = buildCatalog();
    expect(findIsland(catalog, 'math')?.id).toBe('math');
    expect(findIsland(catalog, 'moon')).toBeUndefined();
  });

  it('lists lessons in path order', () => {
    const language = findIsland(buildCatalog(), 'language');
    expect(language).toBeDefined();
    expect(islandLessons(language!).map((lesson) => lesson.lessonId)).toEqual([
      'lang-letters-01',
      'lang-letters-02',
    ]);
  });

  it('finds a lesson with its island and level', () => {
    const location = findLesson(buildCatalog(), 'lang-letters-02');
    expect(location?.island.id).toBe('language');
    expect(location?.level.id).toBe('lang-l1');
  });

  it('next lessons stay on the island', () => {
    const catalog = buildCatalog();
    expect(nextLessons(catalog, 'lang-letters-01', 2).map((lesson) => lesson.lessonId)).toEqual([
      'lang-letters-02',
    ]);
    expect(nextLessons(catalog, 'lang-letters-02', 2)).toEqual([]);
    expect(nextLessons(catalog, 'unknown-lesson', 2)).toEqual([]);
  });

  it('you are here is the first unfinished lesson', () => {
    const language = findIsland(buildCatalog(), 'language');
    expect(language).toBeDefined();
    const finished = new Set(['lang-letters-01']);
    expect(firstUnfinishedLesson(language!, (lessonId) => finished.has(lessonId))?.lessonId).toBe(
      'lang-letters-02',
    );
    expect(firstUnfinishedLesson(language!, () => true)).toBeUndefined();
  });

  it('lists live islands', () => {
    expect(liveIslandIds(buildCatalog())).toEqual(['language', 'math']);
  });
});

describe('islandPaths', () => {
  const catalog = buildCatalog();
  const level = (id: string, lessonIds: string[], contentLanguage?: 'vi') => ({
    id,
    title: { en: id, vi: id },
    ...(contentLanguage ? { contentLanguage } : {}),
    lessons: lessonIds.map((lessonId) => ({ lessonId, version: 1, title: { en: 'x', vi: 'x' } })),
  });
  const island = catalog.islands[0]!;
  island.levels = [
    level('e1', ['en-1']),
    level('v1', ['vi-1', 'vi-2'], 'vi'),
    level('e2', ['en-2']),
  ];

  it('groups the levels by the language they teach', () => {
    expect(islandPaths(island).map((path) => path.levels.map(({ id }) => id))).toEqual([
      ['e1', 'e2'],
      ['v1'],
    ]);
  });

  it('goes on in the same path, over levels of the other one', () => {
    const after = (lessonId: string) => nextLessons(catalog, lessonId, 2).map((l) => l.lessonId);
    expect(after('en-1')).toEqual(['en-2']);
    expect(after('vi-1')).toEqual(['vi-2']);
    expect(after('vi-2')).toEqual([]);
  });
});
