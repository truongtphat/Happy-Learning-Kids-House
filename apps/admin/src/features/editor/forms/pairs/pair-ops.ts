import type { DragPair } from '@dreamylearn/lesson-schema';

export const MIN_PAIRS = 2;
export const MAX_PAIRS = 4;

const PLACEHOLDER_LABEL = '…';

export function addPair(pairs: DragPair[]): DragPair[] {
  if (pairs.length >= MAX_PAIRS) return pairs;
  const usedIds = new Set(pairs.map((pair) => pair.id));
  let number = pairs.length + 1;
  while (usedIds.has(`p${number}`)) number += 1;
  return [
    ...pairs,
    {
      id: `p${number}`,
      item: { label: PLACEHOLDER_LABEL },
      target: { label: PLACEHOLDER_LABEL },
    },
  ];
}

export function removePair(pairs: DragPair[], id: string): DragPair[] {
  if (pairs.length <= MIN_PAIRS) return pairs;
  return pairs.filter((pair) => pair.id !== id);
}
