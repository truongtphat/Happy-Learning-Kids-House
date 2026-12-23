import type { Outfit } from '@dreamylearn/lesson-schema';

import { type DrawnPose, poseUrl } from '../nunu';

/** null: the color of the picture itself, so nothing is drawn over it. */
const SCARF_TINTS: Record<Outfit['scarf'], string | null> = {
  mustard: null,
  coral: '#d98573',
  teal: '#5f9a96',
  lilac: '#a98bc0',
  cream: '#e9dfc8',
};
const BACKPACK_TINTS: Record<Outfit['backpack'], string | null> = {
  blue: null,
  green: '#7d9f6e',
  rose: '#c98585',
  plum: '#8b769f',
  sand: '#c9a874',
};

export type OutfitLayer = { url: string; color: string };

export function outfitLayers(pose: DrawnPose, outfit: Outfit): OutfitLayer[] {
  const parts = [
    { name: 'scarf', color: SCARF_TINTS[outfit.scarf] },
    { name: 'backpack', color: BACKPACK_TINTS[outfit.backpack] },
  ];
  return parts.flatMap(({ name, color }) =>
    color ? [{ url: `/art/nunu/${pose}-${name}-v1.webp`, color }] : [],
  );
}

/** Everything a dressed pose downloads. */
export function dressedPoseUrls(pose: DrawnPose, outfit: Outfit): string[] {
  return [poseUrl(pose), ...outfitLayers(pose, outfit).map(({ url }) => url)];
}
