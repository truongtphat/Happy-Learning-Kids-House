import { describe, expect, it } from 'vitest';

import { cleanLines, PAPER_SIZE, placeOnPaper } from './clean-lines';

const gray = (light: number) => new Uint8ClampedArray([light, light, light, 255]);
const opacity = (light: number, limit?: number) => cleanLines(gray(light), limit)[3];

describe('cleanLines', () => {
  it('makes white clear, black full, and gray something in between', () => {
    expect(opacity(255)).toBe(0);
    expect(opacity(0)).toBe(255);
    expect(opacity(155)).toBe(102);
  });

  it('draws every line in the same ink', () => {
    expect([...cleanLines(new Uint8ClampedArray([200, 0, 0, 255])).slice(0, 3)]).toEqual([
      0x2f, 0x34, 0x37,
    ]);
  });

  it('keeps faint pencil with a higher limit and drops gray paper with a lower one', () => {
    expect(opacity(220)).toBe(0);
    expect(opacity(220, 240)).toBeGreaterThan(0);
    expect(opacity(190)).toBeGreaterThan(0);
    expect(opacity(190, 180)).toBe(0);
  });
});

describe('placeOnPaper', () => {
  it('fits the longer side with 4 % free and puts the picture in the middle', () => {
    const { x, y, width, height } = placeOnPaper(2000, 1000);
    expect([x, y, width, height].map(Math.round)).toEqual([56, 378, 1288, 644]);
    expect(x * 2 + width).toBeCloseTo(PAPER_SIZE);
  });
});
