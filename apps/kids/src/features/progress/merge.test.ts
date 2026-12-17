import { describe, expect, it } from 'vitest';

import { mergeCompletion } from './merge';

const completion = {
  childId: 'local-child',
  lessonId: 'l1',
  stars: 2,
  completedAt: '2026-02-01T10:00:00.000Z',
};

describe('mergeCompletion', () => {
  it('first completion', () => {
    const merged = mergeCompletion(undefined, completion);

    expect(merged.bestStars).toBe(2);
    expect(merged.attempts).toBe(1);
    expect(merged.completedAt).toBe(completion.completedAt);
  });

  it('keeps the best stars', () => {
    const existing = {
      childId: 'local-child',
      lessonId: 'l1',
      bestStars: 3,
      completedAt: '2026-01-01T00:00:00.000Z',
      attempts: 2,
    };

    const merged = mergeCompletion(existing, { ...completion, stars: 1 });

    expect(merged.bestStars).toBe(3);
    expect(merged.attempts).toBe(3);
  });

  it('never undoes a completion', () => {
    const existing = {
      childId: 'local-child',
      lessonId: 'l1',
      bestStars: 1,
      completedAt: '2026-01-01T00:00:00.000Z',
      attempts: 1,
    };

    const merged = mergeCompletion(existing, completion);

    expect(merged.completedAt).toBe('2026-01-01T00:00:00.000Z');
  });
});
