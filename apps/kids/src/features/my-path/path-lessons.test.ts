import { buildCatalog } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import { markAsNewer } from '../packs/newer-lessons';
import type { LessonProgress } from '../progress';
import { pathLessons, pathStars, playableFirst, unfinishedInPath } from './path-lessons';

const PATH = ['math-count-01', 'lang-letters-02', 'lang-letters-01'];
const lessons = pathLessons(buildCatalog(), PATH);
const idsOf = (list: typeof lessons) => list.map(({ lesson }) => lesson.lessonId);

function finished(...lessonIds: string[]): Record<string, LessonProgress> {
  return Object.fromEntries(
    lessonIds.map((lessonId) => [
      lessonId,
      { childId: 'c', lessonId, bestStars: 2, attempts: 1, completedAt: '2026-12-20T10:00:00Z' },
    ]),
  );
}

describe('pathLessons', () => {
  it('keeps the order of the adult, across islands', () => {
    expect(idsOf(lessons)).toEqual(PATH);
  });

  it('skips lessons the catalog does not have, or not yet', () => {
    const catalog = buildCatalog();
    catalog.islands[1]!.status = 'coming_soon';
    expect(idsOf(pathLessons(catalog, ['gone', ...PATH]))).toEqual([
      'lang-letters-02',
      'lang-letters-01',
    ]);
  });
});

describe('unfinishedInPath', () => {
  it('starts with the first unfinished lesson', () => {
    expect(idsOf(unfinishedInPath(lessons, finished('math-count-01')))).toEqual([
      'lang-letters-02',
      'lang-letters-01',
    ]);
  });

  it('leaves out the lesson that was just played', () => {
    expect(idsOf(unfinishedInPath(lessons, {}, 'math-count-01'))[0]).toBe('lang-letters-02');
  });

  it('is empty when every lesson is finished', () => {
    expect(unfinishedInPath(lessons, finished(...PATH))).toEqual([]);
  });
});

it('plays the first lesson that does not wait for a newer app', () => {
  markAsNewer('math-count-01');
  expect(playableFirst(lessons)?.lesson.lessonId).toBe('lang-letters-02');
  expect(playableFirst(lessons.slice(0, 1))).toBeUndefined();
});

it('adds up only the stars of the path', () => {
  expect(pathStars(lessons, finished('math-count-01', 'lang-letters-01', 'other'))).toBe(4);
});
