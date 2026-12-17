import { describe, expect, it } from 'vitest';

import type { LessonProgress } from '../progress/progress-types';
import { mergeServerProgress } from './merge-server-progress';

const CHILD = 'child-1';

function local(
  lessonId: string,
  bestStars: number,
  completedAt?: string,
  attempts = 1,
): LessonProgress {
  return { childId: CHILD, lessonId, bestStars, completedAt, attempts };
}

function server(lessonId: string, bestStars: number, completedAt: string | null, attempts = 1) {
  return { lessonId, bestStars, completedAt, attempts };
}

describe('mergeServerProgress', () => {
  it('bestStarsNeverDecrease', () => {
    const keptHigh = mergeServerProgress([local('a', 3)], [server('a', 1, null)], CHILD)[0];
    const raisedLow = mergeServerProgress([local('a', 1)], [server('a', 3, null)], CHILD)[0];

    expect(keptHigh?.bestStars).toBe(3);
    expect(raisedLow?.bestStars).toBe(3);
  });

  it('keepsTheEarliestCompletion', () => {
    const bothSides = mergeServerProgress(
      [local('a', 1, '2026-12-10T00:00:00.000Z')],
      [server('a', 1, '2026-12-05T00:00:00.000Z')],
      CHILD,
    )[0];
    const serverOnly = mergeServerProgress(
      [local('b', 1)],
      [server('b', 1, '2026-12-05T00:00:00.000Z')],
      CHILD,
    )[0];
    const localOnly = mergeServerProgress(
      [local('c', 1, '2026-12-01T00:00:00.000Z')],
      [server('c', 1, null)],
      CHILD,
    )[0];

    expect(bothSides?.completedAt).toBe('2026-12-05T00:00:00.000Z');
    expect(serverOnly?.completedAt).toBe('2026-12-05T00:00:00.000Z');
    expect(localOnly?.completedAt).toBe('2026-12-01T00:00:00.000Z');
  });

  it('leavesLocalOnlyLessonsAlone', () => {
    const merged = mergeServerProgress(
      [local('a', 2), local('local-only', 3)],
      [server('a', 2, null)],
      CHILD,
    );

    expect(merged.map((row) => row.lessonId)).toEqual(['a']);
  });
});
