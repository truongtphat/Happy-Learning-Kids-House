import type { Catalog } from '@dreamylearn/lesson-schema';
import { buildCatalog } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import type { LessonProgress } from '../progress';
import { findCurrentIsland } from './current-island';

const finished = (entries: Record<string, string | undefined>): Record<string, LessonProgress> =>
  Object.fromEntries(
    Object.entries(entries).map(([lessonId, completedAt]) => [
      lessonId,
      { childId: 'child', lessonId, bestStars: 3, attempts: 1, completedAt },
    ]),
  );

const current = (catalog: Catalog, progress: Record<string, LessonProgress>) => {
  const found = findCurrentIsland(catalog, progress);
  return found && [found.island.id, found.nextLesson.lessonId];
};

describe('findCurrentIsland', () => {
  it('starts on the first live island with its first lesson', () => {
    expect(current(buildCatalog(), {})).toEqual(['language', 'lang-letters-01']);
  });

  it('follows the lesson finished last and offers the next one there', () => {
    const progress = finished({
      'math-count-01': '2026-12-20T10:00:00Z',
      'lang-letters-01': '2026-12-21T10:00:00.000Z',
    });
    expect(current(buildCatalog(), progress)).toEqual(['language', 'lang-letters-02']);
  });

  it('compares moments, not texts', () => {
    const progress = finished({
      'lang-letters-01': '2026-12-21T10:00:00.500Z',
      'math-count-01': '2026-12-21T16:00:00+07:00',
    });
    expect(current(buildCatalog(), progress)?.[0]).toBe('language');
  });

  it('offers the first lesson again when the island is finished', () => {
    const progress = finished({ 'math-count-01': '2026-12-21T10:00:00Z' });
    expect(current(buildCatalog(), progress)).toEqual(['math', 'math-count-01']);
  });

  it('ignores started lessons, unknown lessons and islands that are no longer live', () => {
    const catalog = buildCatalog();
    catalog.islands[1]!.status = 'coming_soon';
    const progress = finished({
      'lang-letters-02': undefined,
      'math-count-01': '2026-12-21T10:00:00Z',
      'removed-lesson': '2026-12-22T10:00:00Z',
    });
    expect(current(catalog, progress)).toEqual(['language', 'lang-letters-01']);
  });

  it('has none without a live island', () => {
    const catalog = buildCatalog();
    for (const island of catalog.islands) island.status = 'coming_soon';
    expect(current(catalog, {})).toBeUndefined();
  });
});
