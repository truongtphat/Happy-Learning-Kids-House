/** Shared look of the items and places in matching and ordering. */
export const TILE_CLASSES =
  'relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border-3 px-0.5 py-1 text-center font-heading leading-tight text-ink md:rounded-3xl md:p-3 sideways-phone:p-1 ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary';

// One row on every size: the columns keep their place, so nothing jumps while a child works.
const COLUMNS = {
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
} as const;

export function rowClasses(count: number): string {
  return `grid gap-2 md:gap-4 ${COLUMNS[count as keyof typeof COLUMNS] ?? 'grid-cols-5'}`;
}

export type PlaceMark = 'none' | 'correct' | 'retry';

export const PLACE_MARK_CLASSES: Record<PlaceMark, string> = {
  none: 'border-primary bg-card',
  correct: 'border-success bg-success-soft',
  retry: 'border-retry bg-retry-soft',
};

export function placeMark(result: PlaceMark, isRight: boolean): PlaceMark {
  // After "try again" only the wrong places are marked; the right ones stay calm.
  return result === 'retry' && isRight ? 'none' : result;
}
