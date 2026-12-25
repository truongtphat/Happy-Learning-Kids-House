import { describe, expect, it } from 'vitest';

import { growth, turnTo } from './handle-math';

const rect = { x: 100, y: 100, width: 100, height: 100 };

describe('handle-math', () => {
  it('grows with the corner, away from the feet', () => {
    expect(growth(rect, 0, { x: 0, y: 0 })).toBe(1);
    expect(growth(rect, 0, { x: 50, y: -100 })).toBeCloseTo(2);
    expect(growth(rect, 0, { x: -25, y: 50 })).toBeCloseTo(0.5);
    // Turned by 90°, the corner is at the bottom right and the feet are at the left.
    expect(growth(rect, 90, { x: 100, y: 50 })).toBeCloseTo(2);
  });

  it('turns around the middle and finds upright again', () => {
    // The handle is 100 px above the middle.
    expect(turnTo(rect, 0, 50, { x: 100, y: 100 })).toBeCloseTo(90);
    expect(turnTo(rect, 90, 50, { x: 0, y: 0 })).toBeCloseTo(90);
    expect(turnTo(rect, 0, 50, { x: 5, y: 0 })).toBe(0);
    expect(turnTo(rect, 0, 50, { x: 10, y: 0 })).toBeCloseTo(5.7, 1);
  });
});
