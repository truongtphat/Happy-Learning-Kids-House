---
category: delivery
title: "M1-04 Palette contrast check"
status: in-progress
updated: 2026-12-16
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/color-and-eye-comfort.md
id: M1-04
milestone: M1
feature: M1-FA
type: build
wave: 1
depends_on: []
model: haiku
owns: [packages/ui/src/contrast/, packages/ui/scripts/, packages/ui/package.json, packages/ui/tsconfig.json, .claude/skills/ux-review/SKILL.md]
---

# M1-04 Palette contrast check

## Goal
Prove in tests that every token pair in `packages/ui/src/theme.css` meets WCAG 2.2 contrast (text ≥ 4.5:1, icons/borders ≥ 3:1), and give the `ux-review` skill a command that prints the contrast table.

## Files
| File | Purpose |
|---|---|
| `packages/ui/src/contrast/contrast.ts` | Pure WCAG math + theme parsing |
| `packages/ui/src/contrast/contrast-pairs.ts` | The pairs we promise (from the color doc) |
| `packages/ui/src/contrast/contrast.test.ts` | Unit tests for the math |
| `packages/ui/src/contrast/theme-contrast.test.ts` | Checks the real `theme.css` |
| `packages/ui/scripts/contrast-report.ts` | CLI: prints a table, exit 1 on any failure |
| `packages/ui/package.json` | `contrast` script, dev deps |
| `packages/ui/tsconfig.json` | Include `scripts`, Node types |
| `.claude/skills/ux-review/SKILL.md` | One line pointing to the command |

Do **not** export the contrast code from `src/index.ts` (it is tooling, not app code).

## Steps
1. `pnpm --filter @dreamylearn/ui add -D tsx @types/node`
   In `package.json` scripts add `"contrast": "tsx scripts/contrast-report.ts"`.
   In `tsconfig.json`: `"types": ["vitest/globals", "@testing-library/jest-dom", "node"]` and `"include": ["src", "scripts", "vitest.config.ts", "vitest.setup.ts"]`.

2. **`src/contrast/contrast.ts`**
```ts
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
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Token name → hex, e.g. { paper: '#faf7f2' }, from the `--color-*` lines of theme.css. */
export function readThemeColors(css: string): Record<string, string> {
  return Object.fromEntries([...css.matchAll(THEME_COLOR_PATTERN)].map(([, name, hex]) => [name, hex.toLowerCase()]));
}
```

3. **`src/contrast/contrast-pairs.ts`** (`white` is the literal `#ffffff` label color on the primary button; every other name is a theme token):
```ts
import { contrastRatio } from './contrast';

export const TEXT_MINIMUM = 4.5;
export const NON_TEXT_MINIMUM = 3;

export type ContrastPair = { foreground: string; background: string; minimum: number };
export type ContrastResult = ContrastPair & { ratio: number; passes: boolean };

const text = (foreground: string, background: string): ContrastPair => ({ foreground, background, minimum: TEXT_MINIMUM });
const nonText = (foreground: string, background: string): ContrastPair => ({ foreground, background, minimum: NON_TEXT_MINIMUM });

export const CONTRAST_PAIRS: ContrastPair[] = [
  text('ink', 'paper'), text('ink', 'card'), text('ink', 'surface-muted'),
  text('ink-soft', 'paper'), text('ink-soft', 'card'), text('ink-soft', 'surface-muted'),
  text('white', 'primary'), text('primary', 'paper'), text('primary', 'card'),
  text('ink', 'primary-soft'), text('ink', 'reward'), text('ink', 'success-soft'), text('ink', 'retry-soft'),
  nonText('success', 'paper'), nonText('success', 'card'),
  nonText('retry', 'paper'), nonText('retry', 'card'),
];

const LITERAL_COLORS: Record<string, string> = { white: '#ffffff' };

export function checkContrast(colors: Record<string, string>, pairs: ContrastPair[] = CONTRAST_PAIRS): ContrastResult[] {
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
```

4. **`scripts/contrast-report.ts`**: read `../src/theme.css` (resolve with `fileURLToPath(new URL('../src/theme.css', import.meta.url))`), `checkContrast(readThemeColors(css))`, print a markdown table `| Foreground | Background | Ratio | Minimum | Result |` with the ratio to 2 decimals and `PASS`/`FAIL`, then `All N pairs pass` or `N pairs fail`; `process.exitCode = 1` when any fail.

5. **`.claude/skills/ux-review/SKILL.md`**: append to step 3 of "When reviewing": ` If \`theme.css\` changed, run \`pnpm --filter @dreamylearn/ui contrast\` (every pair must PASS).`

## Tests to write (don't run; gate M1-TA runs them)
Put `// @vitest-environment node` as the first line of both test files. Read `theme.css` with `readFileSync(fileURLToPath(new URL('../theme.css', import.meta.url)), 'utf8')`.

`contrast.test.ts` (`describe('contrast')`):
| Test name | Asserts |
|---|---|
| `black on white is 21:1` | `contrastRatio('#000000', '#ffffff')` ≈ 21 (`toBeCloseTo(21, 2)`) |
| `a color on itself is 1:1` | `contrastRatio('#3a7699', '#3a7699')` = 1 |
| `order does not matter` | `contrastRatio(a, b)` equals `contrastRatio(b, a)` |
| `expands shorthand hex` | `parseHexColor('#fff')` → `{ r: 255, g: 255, b: 255 }` |
| `rejects invalid colors` | `parseHexColor('blue')` and `parseHexColor('#12345')` throw |
| `reads every theme color` | `readThemeColors(themeCss)` has 18 keys and `paper` is `#faf7f2` |

`theme-contrast.test.ts` (`describe('theme contrast')`):
| Test name | Asserts |
|---|---|
| `every documented pair meets WCAG` | `checkContrast(readThemeColors(themeCss)).filter((r) => !r.passes)` equals `[]` |
| `ink on paper is AAA` | ratio for ink/paper ≥ 7 |
| `fails on an unknown token` | `checkContrast({}, [{ foreground: 'nope', background: 'paper', minimum: 3 }])` throws |

## Static checks (all must pass)
- `pnpm install` → exit 0
- `pnpm --filter @dreamylearn/ui typecheck` → exit 0
- `pnpm --filter @dreamylearn/ui contrast` → prints `All 17 pairs pass`, exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0 (use `pnpm format` / `eslint --fix` to fix)

## Out of scope
Changing any color in `theme.css` (if a pair fails, stop and report it).

## Report (filled in by the sub-agent)
- **Summary:** Added the WCAG contrast math, the promised pair list, a `contrast` report command and the tests from the card. The report passes all 17 pairs against the current `theme.css`, so no color was changed. Tests were written but not run (gate M1-TA runs them).
- **Files changed:** `packages/ui/src/contrast/contrast.ts`, `packages/ui/src/contrast/contrast-pairs.ts`, `packages/ui/src/contrast/contrast.test.ts`, `packages/ui/src/contrast/theme-contrast.test.ts`, `packages/ui/scripts/contrast-report.ts`, `packages/ui/package.json` (tsx, @types/node, `contrast` script), `packages/ui/tsconfig.json`, `pnpm-lock.yaml`, `.claude/skills/ux-review/SKILL.md`.
- **Static checks + results:**
  - `pnpm install`: exit 0
  - `pnpm --filter @dreamylearn/ui typecheck`: exit 0 (after the deviation below)
  - `pnpm --filter @dreamylearn/ui contrast`: `All 17 pairs pass`, exit 0
  - `pnpm lint`: exit 0 (after `eslint --fix` on the three new files, import order only)
  - `pnpm format:check`: exit 0 (after `prettier --write` on the new files only)
- **Deviations from the card:**
  - `contrast.ts`: `readThemeColors` and `contrastRatio` were rewritten to satisfy `noUncheckedIndexedAccess` (`Math.max`/`Math.min` instead of sort-and-destructure; default `''` on regex groups). Same results.
  - `theme-contrast.test.ts`: the `ink on paper` lookup uses `.find(...)` with `inkOnPaper?.ratio`, for the same reason.
  - Lint and format fixes were applied to the new files only (`eslint --fix`, `prettier --write`); no file outside `owns` changed.
- **Notes for the next agent:** The `contrast` script prints its table for the ux-review skill. Nothing from `src/contrast` is exported from `src/index.ts`, as the card requires.
