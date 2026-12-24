import type { MatchAnswer } from '@dreamylearn/lesson-schema';

/** Puts an item on a target; an item already there goes back to the pool. */
export function placeItem(answer: MatchAnswer, itemId: string, targetId: string): MatchAnswer {
  const next: MatchAnswer = {};
  for (const [placedItem, placedTarget] of Object.entries(answer)) {
    if (placedItem !== itemId && placedTarget !== targetId) next[placedItem] = placedTarget;
  }
  next[itemId] = targetId;
  return next;
}

export function removeFromTarget(answer: MatchAnswer, targetId: string): MatchAnswer {
  return Object.fromEntries(
    Object.entries(answer).filter(([, placedTarget]) => placedTarget !== targetId),
  );
}

export function itemOnTarget(answer: MatchAnswer, targetId: string): string | undefined {
  return Object.entries(answer).find(([, placedTarget]) => placedTarget === targetId)?.[0];
}

/** The drop target under a pointer, found by its data attribute. */
export function targetIdAtPoint(x: number, y: number): string | undefined {
  const element = document.elementFromPoint(x, y);
  return element?.closest<HTMLElement>('[data-target-id]')?.dataset.targetId;
}
