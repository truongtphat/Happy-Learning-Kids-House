export type Pixels = { data: Uint8Array | Uint8ClampedArray; width: number; height: number }; // RGBA
/** Polygons as [x, y, x, y, …] in pixels of the pose. */
export type Outline = readonly (readonly number[])[];
type Mask = Uint8Array;

/** The blue-gray bird on the head has the backpack's color, so the search starts below it. */
const BELOW_BIRD = 190;
const LAYER_BRIGHTNESS = 225;
const OPAQUE = 128;

function hueSaturation(red: number, green: number, blue: number): [number, number] {
  const max = Math.max(red, green, blue);
  const range = max - Math.min(red, green, blue);
  if (range === 0) return [0, 0];
  const sector =
    max === red
      ? ((green - blue) / range + 6) % 6
      : max === green
        ? (blue - red) / range + 2
        : (red - green) / range + 4;
  return [sector * 60, range / max];
}

const brightnessOf = (red: number, green: number, blue: number): number =>
  0.3 * red + 0.59 * green + 0.11 * blue;

function maskWhere(
  { data, width, height }: Pixels,
  matches: (hue: number, saturation: number, value: number, x: number, y: number) => boolean,
): Mask {
  const mask = new Uint8Array(width * height);
  for (let index = 0; index < mask.length; index += 1) {
    const [red = 0, green = 0, blue = 0, alpha = 0] = data.subarray(index * 4, index * 4 + 4);
    if (alpha < OPAQUE) continue;
    const [hue, saturation] = hueSaturation(red, green, blue);
    const y = Math.floor(index / width);
    const value = Math.max(red, green, blue);
    if (matches(hue, saturation, value, index % width, y)) mask[index] = 1;
  }
  return mask;
}

function isInside(outline: Outline, x: number, y: number): boolean {
  return outline.some((polygon) => {
    let inside = false;
    for (let i = 0, j = polygon.length - 2; i < polygon.length; j = i, i += 2) {
      const [xi = 0, yi = 0] = polygon.slice(i, i + 2);
      const [xj = 0, yj = 0] = polygon.slice(j, j + 2);
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  });
}

function sumAround(mask: Mask, width: number, height: number, index: number): number {
  const x = index % width;
  const y = Math.floor(index / width);
  let sum = 0;
  for (let row = Math.max(0, y - 1); row <= Math.min(height - 1, y + 1); row += 1) {
    for (let column = Math.max(0, x - 1); column <= Math.min(width - 1, x + 1); column += 1) {
      sum += mask[row * width + column] ?? 0;
    }
  }
  return sum;
}

const grow = (mask: Mask, width: number, height: number): Mask =>
  mask.map((_, index) => (sumAround(mask, width, height, index) > 0 ? 1 : 0));

const invert = (mask: Mask): Mask => mask.map((value) => 1 - value);

const shrink = (mask: Mask, width: number, height: number): Mask =>
  invert(grow(invert(mask), width, height));

/** Clears connected areas smaller than `minimum` pixels. */
function dropSmallAreas(mask: Mask, width: number, minimum: number): Mask {
  const result = mask.slice();
  const seen = new Uint8Array(mask.length);
  for (let start = 0; start < mask.length; start += 1) {
    if (!mask[start] || seen[start]) continue;
    const area = [start];
    seen[start] = 1;
    for (const index of area) {
      const x = index % width;
      const neighbors = [
        x > 0 ? index - 1 : -1,
        x < width - 1 ? index + 1 : -1,
        index - width,
        index + width,
      ];
      for (const neighbor of neighbors) {
        if (mask[neighbor] && !seen[neighbor]) {
          seen[neighbor] = 1;
          area.push(neighbor);
        }
      }
    }
    if (area.length < minimum) for (const index of area) result[index] = 0;
  }
  return result;
}

const fillHoles = (mask: Mask, width: number, maximum: number): Mask =>
  invert(dropSmallAreas(invert(mask), width, maximum));

export function findScarf(pose: Pixels, outline: Outline): Mask {
  const { width, height } = pose;
  let mask = maskWhere(
    pose,
    (hue, saturation, value, x, y) =>
      hue > 27.5 &&
      hue < 90 &&
      saturation > 0.38 &&
      value > 95 &&
      isInside(outline, x + 0.5, y + 0.5),
  );
  for (const step of [grow, grow, shrink, shrink]) mask = step(mask, width, height);
  mask = dropSmallAreas(fillHoles(mask, width, 300), width, 50);
  return grow(mask, width, height);
}

export function findBackpack(pose: Pixels): Mask {
  const mask = maskWhere(
    pose,
    (hue, saturation, _value, _x, y) =>
      y > BELOW_BIRD && hue >= 165 && hue <= 250 && saturation > 0.1,
  );
  return grow(dropSmallAreas(mask, pose.width, 50), pose.width, pose.height);
}

/** The masked part as a bright gray picture with soft edges, ready to be multiplied by a color. */
export function grayLayer(pose: Pixels, mask: Mask): Pixels {
  const { width, height } = pose;
  const brightness = (index: number): number => {
    const [red = 0, green = 0, blue = 0] = pose.data.subarray(index * 4, index * 4 + 3);
    return brightnessOf(red, green, blue);
  };
  const sorted = [...mask.keys()]
    .filter((index) => mask[index])
    .map(brightness)
    .sort((a, b) => a - b);
  const reference = sorted[Math.floor(sorted.length * 0.8)] ?? LAYER_BRIGHTNESS;
  const data = new Uint8ClampedArray(pose.data.length);
  for (let index = 0; index < mask.length; index += 1) {
    const coverage = sumAround(mask, width, height, index) / 9;
    if (coverage === 0) continue;
    const gray = (brightness(index) * LAYER_BRIGHTNESS) / reference;
    data.set([gray, gray, gray, coverage * (pose.data[index * 4 + 3] ?? 0)], index * 4);
  }
  return { data, width, height };
}
