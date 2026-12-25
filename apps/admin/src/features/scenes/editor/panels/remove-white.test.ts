import { describe, expect, it } from 'vitest';

import { removeWhite } from './remove-white';

/** `.` white, `#` dark, `n` nearly white. Gives the alpha of every point in rows. */
function alphas(rows: string[]): number[][] {
  const width = rows[0]!.length;
  const levels: Record<string, number> = { '.': 255, n: 240, '#': 20 };
  const pixels = new Uint8ClampedArray(
    rows
      .join('')
      .split('')
      .flatMap((point) => [levels[point]!, levels[point]!, levels[point]!, 255]),
  );
  const result = removeWhite(pixels, width, rows.length);
  return rows.map((row, y) => [...row].map((_point, x) => result[(y * width + x) * 4 + 3]!));
}

describe('removeWhite', () => {
  it('clears the outside, softens the edge and keeps white inside', () => {
    const picture = ['.......', '.#####.', '.#####.', '.##.##.', '.#####.', '.#####.', 'n......'];
    const result = alphas(picture);
    expect(result[0]).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(result[6]![0]).toBe(0);
    expect(result[1]).toEqual([0, 128, 128, 128, 128, 128, 0]);
    expect(result[2]).toEqual([0, 128, 255, 255, 255, 128, 0]);
    // The eye.
    expect(result[3]![3]).toBe(255);
  });

  it('leaves a picture without a white edge alone', () => {
    expect(
      alphas(['###', '#.#', '###'])
        .flat()
        .every((alpha) => alpha === 255),
    ).toBe(true);
  });
});
