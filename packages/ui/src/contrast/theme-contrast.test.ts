// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { readThemeColors } from './contrast';
import { checkContrast } from './contrast-pairs';

const themeCss = readFileSync(fileURLToPath(new URL('../theme.css', import.meta.url)), 'utf8');

describe('theme contrast', () => {
  it('every documented pair meets WCAG', () => {
    const failures = checkContrast(readThemeColors(themeCss)).filter((result) => !result.passes);
    expect(failures).toEqual([]);
  });

  it('ink on paper is AAA', () => {
    const inkOnPaper = checkContrast(readThemeColors(themeCss)).find(
      (result) => result.foreground === 'ink' && result.background === 'paper',
    );
    expect(inkOnPaper?.ratio).toBeGreaterThanOrEqual(7);
  });

  it('fails on an unknown token', () => {
    expect(() =>
      checkContrast({}, [{ foreground: 'nope', background: 'paper', minimum: 3 }]),
    ).toThrow();
  });
});
