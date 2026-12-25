import { describe, expect, it } from 'vitest';

import { followPinch, keepInside, type Pinch, type View, WHOLE_PAPER, zoomAt } from './zoom';

const pinch = (distance: number, x: number, y: number): Pinch => ({ distance, middle: { x, y } });

function expectPaperFillsFrame({ zoom, x, y }: View): void {
  for (const corner of [x, y]) {
    expect(corner).toBeLessThanOrEqual(0);
    expect(corner + zoom).toBeGreaterThanOrEqual(1 - 1e-9);
  }
}

describe('zoom', () => {
  it.each([
    { zoom: 2, x: 0.4, y: -3 },
    { zoom: 9, x: -20, y: 1 },
    { zoom: 0.2, x: -1, y: -1 },
  ])('never shows anything beside the paper: %o', (view) => {
    expectPaperFillsFrame(keepInside(view));
  });

  it('brings the last mark to the middle', () => {
    expect(zoomAt(WHOLE_PAPER, 2, { x: 0.5, y: 0.6 })).toEqual({ zoom: 2, x: -0.5, y: -0.7 });
  });

  it('goes back to the whole paper instead of nearly the whole', () => {
    const near = zoomAt(WHOLE_PAPER, 1.6, { x: 0.5, y: 0.5 });
    expect(zoomAt(near, 1 / 1.6, { x: 0.1, y: 0.1 })).toEqual(WHOLE_PAPER);
  });

  it('stops at four times', () => {
    let view = WHOLE_PAPER;
    for (let press = 0; press < 6; press += 1) view = zoomAt(view, 1.6, { x: 1, y: 1 });
    expect(view.zoom).toBe(4);
    expectPaperFillsFrame(view);
  });

  it('keeps what is between two fingers between them', () => {
    const start: View = { zoom: 1.5, x: -0.2, y: -0.3 };
    const next = followPinch(start, pinch(100, 0.5, 0.5), pinch(180, 0.45, 0.55));
    const held = (view: View, x: number): number => (x - view.x) / view.zoom;
    expect(next.zoom).toBeCloseTo(2.7);
    expect(held(next, 0.45)).toBeCloseTo(held(start, 0.5));
  });
});
