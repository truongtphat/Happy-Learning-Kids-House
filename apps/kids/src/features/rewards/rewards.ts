export const REWARD_SLUGS = ['first-lesson', 'five-lessons', 'ten-lessons', 'three-stars'] as const;

export type RewardSlug = (typeof REWARD_SLUGS)[number];

export const stickerSrc = (slug: RewardSlug) => `/art/stickers/${slug}.webp`;
