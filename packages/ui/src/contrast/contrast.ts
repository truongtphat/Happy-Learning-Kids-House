export type Rgb = { r: number; g: number; b: number };

const HEX_PATTERN = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const THEME_COLOR_PATTERN = /--color-([a-z-]+):\s*(#[0-9a-fA-F]{3,6})\s*;/g;

export function parseHexColor(hex: string): Rgb {
  if (!HEX_PATTERN.test(hex)) throw new Error(`Not a hex color: ${hex}`);
  let digits = hex.slice(1);
  if (digits.length === 3) digits = [...digits].map((digit) => digit + digit).join('');
  return {
    r: parseInt(digits.slice(0, 2), 16),
    g: parseInt(digits.slice(2, 4), 16),
    b: parseInt(digits.slice(4, 6), 16),
  };
}

function linearChannel(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHexColor(hex);
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b);
}

export function contrastRatio(first: string, second: string): number {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Token name → hex, e.g. { paper: '#faf7f2' }, from the `--color-*` lines of theme.css. */
export function readThemeColors(css: string): Record<string, string> {
  return Object.fromEntries(
    [...css.matchAll(THEME_COLOR_PATTERN)].map(([, name = '', hex = '']) => [
      name,
      hex.toLowerCase(),
    ]),
  );
}
