import type { SequenceItem } from '@dreamylearn/lesson-schema';

export const MIN_ITEMS = 3;
export const MAX_ITEMS = 5;

const PLACEHOLDER_LABEL = '…';

export function addItem(items: SequenceItem[]): SequenceItem[] {
  if (items.length >= MAX_ITEMS) return items;
  const usedIds = new Set(items.map((item) => item.id));
  let number = items.length + 1;
  while (usedIds.has(`s${number}`)) number += 1;
  return [...items, { id: `s${number}`, label: PLACEHOLDER_LABEL }];
}

export function removeItem(items: SequenceItem[], id: string): SequenceItem[] {
  if (items.length <= MIN_ITEMS) return items;
  return items.filter((item) => item.id !== id);
}

// Moves one step earlier (-1) or later (+1); the ids travel with their items.
export function moveItem(items: SequenceItem[], id: string, step: -1 | 1): SequenceItem[] {
  const from = items.findIndex((item) => item.id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= items.length) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return items;
  next.splice(to, 0, moved);
  return next;
}
