import { contrastRatio } from './contrast';

export const TEXT_MINIMUM = 4.5;
export const NON_TEXT_MINIMUM = 3;

export type ContrastPair = { foreground: string; background: string; minimum: number };
export type ContrastResult = ContrastPair & { ratio: number; passes: boolean };

const text = (foreground: string, background: string): ContrastPair => ({
  foreground,
  background,
  minimum: TEXT_MINIMUM,
});
const nonText = (foreground: string, background: string): ContrastPair => ({
  foreground,
  background,
  minimum: NON_TEXT_MINIMUM,
});

export const CONTRAST_PAIRS: ContrastPair[] = [
  text('ink', 'paper'),
  text('ink', 'card'),
  text('ink', 'surface-muted'),
  text('ink-soft', 'paper'),
  text('ink-soft', 'card'),
  text('ink-soft', 'surface-muted'),
  text('white', 'primary'),
  text('primary', 'paper'),
  text('primary', 'card'),
  text('ink', 'primary-soft'),
  text('ink', 'reward'),
  text('ink', 'success-soft'),
  text('ink', 'retry-soft'),
  nonText('white', 'success'),
  nonText('white', 'retry'),
  nonText('success', 'paper'),
  nonText('success', 'card'),
  nonText('retry', 'paper'),
  nonText('retry', 'card'),
];

const LITERAL_COLORS: Record<string, string> = { white: '#ffffff' };

export function checkContrast(
  colors: Record<string, string>,
  pairs: ContrastPair[] = CONTRAST_PAIRS,
): ContrastResult[] {
  const lookup = (name: string) => {
    const hex = colors[name] ?? LITERAL_COLORS[name];
    if (!hex) throw new Error(`Unknown color token: ${name}`);
    return hex;
  };
  return pairs.map((pair) => {
    const ratio = contrastRatio(lookup(pair.foreground), lookup(pair.background));
    return { ...pair, ratio, passes: ratio >= pair.minimum };
  });
}
