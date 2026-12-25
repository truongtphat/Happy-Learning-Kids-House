import type { Area } from './paper';

const MAX_STEPS = 40;
/** All steps together: about 96 MB of pictures. */
const MAX_POINTS = 24_000_000;

/** A part of the paper as it was before a change. */
export type Step<Picture> = { area: Area; picture: Picture };

export interface History<Picture> {
  canUndo(): boolean;
  canRedo(): boolean;
  add(step: Step<Picture>): void;
  /** Gives the step to put back. `keepNow` takes a picture of the same area first, for the way back. */
  undo(keepNow: (area: Area) => Picture): Step<Picture> | undefined;
  redo(keepNow: (area: Area) => Picture): Step<Picture> | undefined;
  clear(): void;
}

export function createHistory<Picture>(free: (picture: Picture) => void): History<Picture> {
  let past: Step<Picture>[] = [];
  let future: Step<Picture>[] = [];

  const drop = (steps: Step<Picture>[]): void => steps.forEach(({ picture }) => free(picture));
  const move = (
    from: Step<Picture>[],
    to: Step<Picture>[],
    keepNow: (area: Area) => Picture,
  ): Step<Picture> | undefined => {
    const step = from.pop();
    if (step) to.push({ area: step.area, picture: keepNow(step.area) });
    return step;
  };

  return {
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
    add(step) {
      drop(future);
      future = [];
      past.push(step);
      drop(past.splice(0, countTooOld(past)));
    },
    undo: (keepNow) => move(past, future, keepNow),
    redo: (keepNow) => move(future, past, keepNow),
    clear() {
      drop(past);
      drop(future);
      past = [];
      future = [];
    },
  };
}

function countTooOld(steps: readonly Step<unknown>[]): number {
  let points = 0;
  for (let index = steps.length - 1; index >= 0; index -= 1) {
    const { area } = steps[index]!;
    points += area.width * area.height;
    if (points > MAX_POINTS || steps.length - index > MAX_STEPS) return index + 1;
  }
  return 0;
}
