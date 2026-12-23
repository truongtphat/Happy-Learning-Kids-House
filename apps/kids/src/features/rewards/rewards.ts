import type { DrawnPose } from '../../shared/ui/nunu';

/** In the order of the album. */
export const REWARD_SLUGS = ['first-lesson', 'three-stars', 'five-lessons', 'ten-lessons'] as const;

export type RewardSlug = (typeof REWARD_SLUGS)[number];

export const STICKER_POSES: Record<RewardSlug, DrawnPose> = {
  'first-lesson': 'wave',
  'three-stars': 'clap',
  'five-lessons': 'thumb',
  'ten-lessons': 'point',
};
