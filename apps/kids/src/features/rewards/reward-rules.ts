import type { LessonProgress } from '../progress';
import { REWARD_SLUGS, type RewardSlug } from './rewards';

export type RewardProgress = Pick<LessonProgress, 'bestStars' | 'completedAt'>;

const LESSONS_NEEDED: Partial<Record<RewardSlug, number>> = {
  'first-lesson': 1,
  'five-lessons': 5,
  'ten-lessons': 10,
};
const STARS_NEEDED = 3;

/** The same rules as RewardRules.cs on the server: change both together. */
export function rewardsFor(progress: readonly RewardProgress[]): RewardSlug[] {
  const threeStars = progress.some(({ bestStars }) => bestStars >= STARS_NEEDED);
  return REWARD_SLUGS.filter((slug) =>
    slug === 'three-stars' ? threeStars : lessonsToGo(slug, progress) === 0,
  );
}

/** How many more lessons a sticker needs; undefined when it is not about the number of lessons. */
export function lessonsToGo(
  slug: RewardSlug,
  progress: readonly RewardProgress[],
): number | undefined {
  const needed = LESSONS_NEEDED[slug];
  if (needed === undefined) return undefined;
  return Math.max(0, needed - progress.filter(({ completedAt }) => completedAt).length);
}

/** What the server gave and what this device can already tell; never less than either. */
export function earnedRewards(
  progress: readonly RewardProgress[],
  fromServer: readonly string[],
): RewardSlug[] {
  const fromRules = rewardsFor(progress);
  return REWARD_SLUGS.filter((slug) => fromRules.includes(slug) || fromServer.includes(slug));
}
