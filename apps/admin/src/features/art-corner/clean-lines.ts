/** The paper of the Art corner. */
export const PAPER_SIZE = 1400;
export const DEFAULT_LINE_LIMIT = 215;
export const LINE_LIMITS = { min: 150, max: 240 };

const INK = [0x2f, 0x34, 0x37] as const;
const LINE_GAIN = 1.7;
const PAPER_SHARE = 0.92;

/** A scan of dark lines on white becomes lines only: the lighter a point, the clearer it gets. */
export function cleanLines(
  scan: Uint8ClampedArray,
  limit = DEFAULT_LINE_LIMIT,
): Uint8ClampedArray<ArrayBuffer> {
  const lines = new Uint8ClampedArray(scan.length);
  for (let point = 0; point < scan.length; point += 4) {
    const light = 0.3 * scan[point]! + 0.59 * scan[point + 1]! + 0.11 * scan[point + 2]!;
    lines[point] = INK[0];
    lines[point + 1] = INK[1];
    lines[point + 2] = INK[2];
    lines[point + 3] = (limit - light) * LINE_GAIN;
  }
  return lines;
}

export type Place = { x: number; y: number; width: number; height: number };

/** In the middle of the paper, as large as it fits, with 4 % free on every side. */
export function placeOnPaper(width: number, height: number): Place {
  const scale = (PAPER_SIZE * PAPER_SHARE) / Math.max(width, height);
  const placed = { width: width * scale, height: height * scale };
  return {
    ...placed,
    x: (PAPER_SIZE - placed.width) / 2,
    y: (PAPER_SIZE - placed.height) / 2,
  };
}
