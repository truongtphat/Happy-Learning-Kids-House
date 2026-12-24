import { type Language, localize } from '@dreamylearn/language';
import type { FillBlankActivity, FillBlankAnswer } from '@dreamylearn/lesson-schema';

import { seededShuffle } from '../shared/seeded-shuffle';

export type BlankTile = { id: string; text: string };

export function tilesFor(
  { id: activityId, blanks, extra = [] }: FillBlankActivity,
  language: Language,
): BlankTile[] {
  const labels = [...blanks.map(({ answer }) => answer), ...extra];
  const tiles = labels.map((label, index) => ({
    id: `tile${index + 1}`,
    text: localize(label, language),
  }));
  return seededShuffle(tiles, activityId);
}

/** The answer holds texts, so of two equal tiles the first one counts as used. */
export function usedTileIds(tiles: readonly BlankTile[], answer: FillBlankAnswer): Set<string> {
  const usedIds = new Set<string>();
  for (const text of Object.values(answer)) {
    const tile = tiles.find((each) => each.text === text && !usedIds.has(each.id));
    if (tile) usedIds.add(tile.id);
  }
  return usedIds;
}

export function withoutBlank(answer: FillBlankAnswer, blankId: string): FillBlankAnswer {
  return Object.fromEntries(Object.entries(answer).filter(([id]) => id !== blankId));
}
