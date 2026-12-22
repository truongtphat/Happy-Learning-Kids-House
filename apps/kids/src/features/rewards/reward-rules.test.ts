import { describe, expect, it } from 'vitest';

import { earnedRewards, lessonsToGo, type RewardProgress, rewardsFor } from './reward-rules';

const finished = (count: number, bestStars: number): RewardProgress[] =>
  Array.from({ length: count }, () => ({ bestStars, completedAt: '2026-12-22T10:00:00Z' }));

// The same cases as RewardRulesTests.cs (api/tests): change both together.
describe('rewardsFor', () => {
  it('gives nothing before the first lesson', () => {
    expect(rewardsFor([])).toEqual([]);
  });

  it('gives the first sticker for one lesson', () => {
    expect(rewardsFor(finished(1, 1))).toEqual(['first-lesson']);
  });

  it('keeps the earlier stickers at five and ten', () => {
    expect(rewardsFor(finished(4, 2))).toEqual(['first-lesson']);
    expect(rewardsFor(finished(5, 2))).toEqual(['first-lesson', 'five-lessons']);
    expect(rewardsFor(finished(10, 2))).toEqual(['first-lesson', 'five-lessons', 'ten-lessons']);
  });

  it('needs three stars in one lesson for three-stars', () => {
    expect(rewardsFor(finished(1, 3))).toContain('three-stars');
    expect(rewardsFor(finished(1, 2))).not.toContain('three-stars');
  });

  it('does not count a lesson that was only started', () => {
    expect(rewardsFor([{ bestStars: 0 }])).toEqual([]);
  });
});

describe('lessonsToGo', () => {
  it('counts down to zero', () => {
    expect(lessonsToGo('five-lessons', finished(3, 1))).toBe(2);
    expect(lessonsToGo('five-lessons', finished(7, 1))).toBe(0);
    expect(lessonsToGo('three-stars', finished(3, 1))).toBeUndefined();
  });
});

describe('earnedRewards', () => {
  it('joins both lists, ignores unknown stickers and takes nothing back', () => {
    expect(earnedRewards(finished(1, 1), ['ten-lessons', 'from-the-future'])).toEqual([
      'first-lesson',
      'ten-lessons',
    ]);
  });
});
