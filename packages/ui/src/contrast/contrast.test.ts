// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { contrastRatio, parseHexColor, readThemeColors } from './contrast';

const themeCss = readFileSync(fileURLToPath(new URL('../theme.css', import.meta.url)), 'utf8');

describe('contrast', () => {
  it('black on white is 21:1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 2);
  });

  it('a color on itself is 1:1', () => {
    expect(contrastRatio('#3a7699', '#3a7699')).toBe(1);
  });

  it('order does not matter', () => {
    const first = '#2f3437';
    const second = '#faf7f2';
    expect(contrastRatio(first, second)).toBe(contrastRatio(second, first));
  });

  it('expands shorthand hex', () => {
    expect(parseHexColor('#fff')).toEqual({ r: 255, g: 255, b: 255 });
  });

  it('rejects invalid colors', () => {
    expect(() => parseHexColor('blue')).toThrow();
    expect(() => parseHexColor('#12345')).toThrow();
  });

  it('reads every theme color', () => {
    const colors = readThemeColors(themeCss);
    expect(Object.keys(colors)).toHaveLength(18);
    expect(colors.paper).toBe('#faf7f2');
  });
});
