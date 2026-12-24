export type PathPoint = { x: number; y: number; pressure: number };

export interface StrokePath {
  /** The points to stamp on the way to where the hand is now. */
  moveTo(next: PathPoint): PathPoint[];
  /** Where the hand was last seen. The curve ends a little before it. */
  last(): PathPoint;
}

/** Follows the hand in curves through the middle of each two points, with even steps of `gap`. */
export function createStrokePath(start: PathPoint, gap: number): StrokePath {
  let last = start;
  let middle = start;
  let rest = 0;

  return {
    last: () => last,
    moveTo(next) {
      const end = halfway(last, next);
      const length = distance(middle, last) + distance(last, end);
      const points: PathPoint[] = [];
      let along = gap - rest;
      for (; along <= length; along += gap) {
        points.push(pointOnCurve(middle, last, end, along / length));
      }
      rest = length - (along - gap);
      middle = end;
      last = next;
      return points;
    },
  };
}

function halfway(from: PathPoint, to: PathPoint): PathPoint {
  return {
    x: (from.x + to.x) / 2,
    y: (from.y + to.y) / 2,
    pressure: (from.pressure + to.pressure) / 2,
  };
}

function distance(from: PathPoint, to: PathPoint): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

function pointOnCurve(from: PathPoint, bend: PathPoint, to: PathPoint, part: number): PathPoint {
  const left = 1 - part;
  const curve = (a: number, b: number, c: number): number =>
    left * left * a + 2 * left * part * b + part * part * c;
  return {
    x: curve(from.x, bend.x, to.x),
    y: curve(from.y, bend.y, to.y),
    pressure: left * from.pressure + part * to.pressure,
  };
}
