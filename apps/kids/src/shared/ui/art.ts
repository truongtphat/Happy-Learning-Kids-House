import type { IslandId } from '@dreamylearn/lesson-schema';

export type ArtAsset = { name: string; width: number; height: number };

export const ART_WIDTHS = [480, 960, 1600] as const;
export const WORLD_MAP_ART: ArtAsset = { name: 'world-map-v1', width: 2688, height: 1512 };
export const ISLAND_ART: Record<IslandId, ArtAsset> = {
  language: { name: 'island-language-v1', width: 1728, height: 2304 },
  math: { name: 'island-math-v1', width: 1728, height: 2304 },
  science: { name: 'island-science-v1', width: 1728, height: 2304 },
  logic: { name: 'island-logic-v1', width: 1728, height: 2304 },
  stories: { name: 'island-stories-v1', width: 1728, height: 2304 },
};
