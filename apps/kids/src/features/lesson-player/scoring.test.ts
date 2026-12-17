import { describe, expect, it } from 'vitest';

import { type ActivityOutcome, scoreLesson } from './scoring';

const firstTry = (activityId: string): ActivityOutcome => ({ activityId, attempts: 1 });
const retried = (activityId: string): ActivityOutcome => ({ activityId, attempts: 3 });
const skipped = (activityId: string): ActivityOutcome => ({
  activityId,
  attempts: 0,
  skipped: true,
});

describe('scoreLesson', () => {
  it('all first tries earn three stars', () => {
    const outcomes = [firstTry('a'), firstTry('b'), firstTry('c'), firstTry('d')];
    expect(scoreLesson(outcomes, { stars: 3, xp: 20 })).toEqual({
      stars: 3,
      xp: 20,
      firstTryCount: 4,
    });
  });

  it('half first tries earn two stars', () => {
    const outcomes = [firstTry('a'), firstTry('b'), retried('c'), retried('d')];
    expect(scoreLesson(outcomes, { stars: 3, xp: 20 }).stars).toBe(2);
  });

  it('finishing always earns one star', () => {
    const outcomes = [retried('a'), retried('b'), retried('c')];
    expect(scoreLesson(outcomes, { stars: 3, xp: 20 }).stars).toBe(1);
  });

  it('stars are capped by the pack', () => {
    const outcomes = [firstTry('a'), firstTry('b')];
    expect(scoreLesson(outcomes, { stars: 2, xp: 10 }).stars).toBe(2);
  });

  it('skipped activities do not count', () => {
    const outcomes = [firstTry('a'), skipped('b')];
    expect(scoreLesson(outcomes, { stars: 3, xp: 20 })).toEqual({
      stars: 3,
      xp: 20,
      firstTryCount: 1,
    });
  });

  it('only skipped activities give the pack stars', () => {
    const outcomes = [skipped('a'), skipped('b')];
    expect(scoreLesson(outcomes, { stars: 2, xp: 10 }).stars).toBe(2);
  });
});
