import { describe, expect, it } from 'vitest';

import { createStrokePath, type PathPoint } from './stroke-path';

const GAP = 5;
const at = (x: number, y = 0, pressure = 0.5): PathPoint => ({ x, y, pressure });

function draw(points: readonly PathPoint[]): PathPoint[] {
  const path = createStrokePath(points[0]!, GAP);
  return points.slice(1).flatMap((point) => path.moveTo(point));
}

const steps = (points: readonly PathPoint[]): number[] =>
  points.slice(1).map((point, index) => point.x - points[index]!.x);

describe('stroke path', () => {
  it.each([
    ['slow', 1],
    ['fast', 80],
  ])('keeps an even distance when the hand is %s', (_speed, step) => {
    const stamps = draw(Array.from({ length: 200 }, (_, index) => at(index * step)));
    // The first half step speeds up from the resting hand, as in the approved prototype.
    for (const distance of steps(stamps.filter(({ x }) => x > step / 2))) {
      expect(distance).toBeGreaterThan(GAP * 0.7);
      expect(distance).toBeLessThan(GAP * 1.4);
    }
    const length = 199 * step;
    expect(Math.abs(stamps.length - length / GAP)).toBeLessThan(step / GAP + 2);
  });

  it('keeps a straight line straight', () => {
    const stamps = draw([at(0, 0), at(30, 15), at(100, 50), at(300, 150)]);
    for (const { x, y } of stamps) expect(y).toBeCloseTo(x / 2);
  });

  it('adds nothing for a hand that stays in its place', () => {
    expect(draw([at(10), at(10), at(10)])).toEqual([]);
  });

  it('carries a short rest over to the next move', () => {
    const path = createStrokePath(at(0), GAP);
    expect(path.moveTo(at(4))).toHaveLength(0);
    // The curve is now at 2, and goes on to 6.
    expect(path.moveTo(at(8))).toHaveLength(1);
    expect(path.last()).toEqual(at(8));
  });

  it('changes the pressure little by little', () => {
    const pressures = draw([at(0, 0, 0.2), at(100, 0, 0.8), at(200, 0, 0.8)]).map(
      (point) => point.pressure,
    );
    expect(pressures).toEqual([...pressures].sort((a, b) => a - b));
    expect(pressures[0]).toBeLessThan(0.25);
    expect(pressures.at(-1)).toBeCloseTo(0.8, 1);
  });
});
