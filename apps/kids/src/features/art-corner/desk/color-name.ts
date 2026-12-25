/** The names a child hears, with colors they are meant for: a pale one needs its own example. */
const NAMED_COLORS = {
  red: ['#d8433b'],
  orange: ['#ee8a35'],
  yellow: ['#f5cb3c'],
  lightGreen: ['#9cc74b', '#d3e5a4', '#a5d3b0'],
  green: ['#3f8f4f'],
  darkGreen: ['#2f5d43'],
  turquoise: ['#4fb3ad'],
  skyBlue: ['#6cbbe0', '#a9b8e3'],
  blue: ['#2f62ae'],
  purple: ['#7f55a5'],
  lightPurple: ['#cbb4e0'],
  pink: ['#ec86ab', '#f2a8a0'],
  lightPink: ['#f3bfd6'],
  peach: ['#f2bd97'],
  lightBrown: ['#c08a5a'],
  brown: ['#8a5a37'],
  darkBrown: ['#53321f'],
  gray: ['#9aa0a4'],
  black: ['#33302e'],
  white: ['#f7f5f0'],
  olive: ['#8a8a48'],
  cream: ['#fae7a0', '#dccbb8'],
} as const;

export type ColorName = keyof typeof NAMED_COLORS;

type SeenColor = { light: number; a: number; b: number };

/** People name a color by its hue; how light it is matters less. */
const WEIGHT_OF_LIGHT = 0.3;

const EXAMPLES = (Object.keys(NAMED_COLORS) as ColorName[]).flatMap((name) =>
  NAMED_COLORS[name].map((color) => ({ name, seen: asSeen(color) })),
);

/** The nearest name for any color chosen in the Studio. */
export function colorName(color: string): ColorName {
  const seen = asSeen(color);
  return EXAMPLES.reduce((best, example) =>
    distance(seen, example.seen) < distance(seen, best.seen) ? example : best,
  ).name;
}

function distance(first: SeenColor, second: SeenColor): number {
  return Math.hypot(
    (first.light - second.light) * WEIGHT_OF_LIGHT,
    first.a - second.a,
    first.b - second.b,
  );
}

/** Oklab: equal steps in these numbers look like equal steps to the eye. */
function asSeen(color: string): SeenColor {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const part = parseInt(color.slice(start, start + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459945 * blue);
  const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  return {
    light: 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short,
    a: 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short,
    b: 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short,
  };
}
