/** Every one of red, green and blue above this counts as paper. */
const WHITE = 238;
const CLEAR = 10;
const EDGE_ALPHA = 128;

/**
 * Makes the white around a figure see-through. It starts at the four edges and follows only
 * connected points, so white inside the figure (eyes, belly) stays.
 */
export function removeWhite(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray<ArrayBuffer> {
  const result = new Uint8ClampedArray(pixels);
  const isOutside = new Uint8Array(width * height);
  const waiting: number[] = [];

  function visit(point: number) {
    if (isOutside[point]) return;
    const at = point * 4;
    const isPaper = pixels[at]! > WHITE && pixels[at + 1]! > WHITE && pixels[at + 2]! > WHITE;
    if (!isPaper && pixels[at + 3]! > CLEAR) return;
    isOutside[point] = 1;
    waiting.push(point);
  }

  function forNeighbours(point: number, act: (neighbour: number) => void) {
    const x = point % width;
    if (x > 0) act(point - 1);
    if (x < width - 1) act(point + 1);
    if (point >= width) act(point - width);
    if (point < width * (height - 1)) act(point + width);
  }

  for (let x = 0; x < width; x += 1) {
    visit(x);
    visit(x + width * (height - 1));
  }
  for (let y = 0; y < height; y += 1) {
    visit(y * width);
    visit(y * width + width - 1);
  }
  while (waiting.length > 0) forNeighbours(waiting.pop()!, visit);

  isOutside.forEach((outside, point) => {
    if (!outside) return;
    result[point * 4 + 3] = 0;
    // One softer point, or the figure would look cut out with scissors.
    forNeighbours(point, (neighbour) => {
      const alpha = neighbour * 4 + 3;
      if (!isOutside[neighbour]) result[alpha] = Math.min(pixels[alpha]!, EDGE_ALPHA);
    });
  });
  return result;
}
