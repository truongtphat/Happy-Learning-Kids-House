import type { Rect } from '../logic/geometry';
import type { Point } from './use-drag';

const SNAP_DEGREES = 3;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

function rotate(point: Point, center: Point, degrees: number): Point {
  const angle = toRadians(degrees);
  const x = point.x - center.x;
  const y = point.y - center.y;
  return {
    x: center.x + x * Math.cos(angle) - y * Math.sin(angle),
    y: center.y + x * Math.sin(angle) + y * Math.cos(angle),
  };
}

const centerOf = (rect: Rect): Point => ({
  x: rect.x + rect.width / 2,
  y: rect.y + rect.height / 2,
});

const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });

/** How much larger a friend gets when its top right corner is pulled. Its feet are the fixed point. */
export function growth(rect: Rect, turn: number, moved: Point): number {
  const center = centerOf(rect);
  const corner = rotate({ x: rect.x + rect.width, y: rect.y }, center, turn);
  const feet = rotate({ x: center.x, y: rect.y + rect.height }, center, turn);
  const pulled = add(corner, moved);
  return (
    Math.hypot(pulled.x - feet.x, pulled.y - feet.y) /
    Math.hypot(corner.x - feet.x, corner.y - feet.y)
  );
}

/** The new angle when the handle above a friend is pulled around it. Upright is easy to find again. */
export function turnTo(rect: Rect, turn: number, handleDistance: number, moved: Point): number {
  const center = centerOf(rect);
  const top = { x: center.x, y: rect.y - handleDistance };
  const pulled = add(rotate(top, center, turn), moved);
  const angle = (Math.atan2(pulled.x - center.x, center.y - pulled.y) * 180) / Math.PI;
  return Math.abs(angle) <= SNAP_DEGREES ? 0 : angle;
}
