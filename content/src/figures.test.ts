import { describe, expect, it } from 'vitest';

import { figureSvg, isFigure } from './figures';

const count = (svg: string, part: string) => svg.split(part).length - 1;

describe('figureSvg', () => {
  it('draws one block for every one of the number', () => {
    expect(count(figureSvg('fig-blocks-34.webp'), '<rect')).toBe(34);
    expect(count(figureSvg('fig-blocks-99.webp'), '<rect')).toBe(99);
  });

  it('keeps the blocks of the widest number inside the picture', () => {
    const edges = [...figureSvg('fig-blocks-99.webp').matchAll(/<rect x="([\d.-]+)"/g)].map(
      (match) => Number(match[1]),
    );
    expect(Math.min(...edges)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...edges) + 36).toBeLessThanOrEqual(512);
  });

  it('points the short hand to the hour', () => {
    expect(figureSvg('fig-clock-3.webp')).toContain('M256 256 L348.0 256.0');
    expect(figureSvg('fig-clock-12.webp')).toContain('M256 256 L256.0 164.0');
  });

  it('puts the tip of the pencil above its centimetre mark', () => {
    const svg = figureSvg('fig-ruler-6.webp');
    const mark = /<text x="(\d+)"[^>]*>6</.exec(svg)![1];
    expect(svg).toContain(`L${mark} 195`);
  });

  it('draws the biscuits on the plate, none on an empty one', () => {
    expect(count(figureSvg('fig-plate-0.webp'), 'r="42"')).toBe(0);
    expect(count(figureSvg('fig-plate-4.webp'), 'r="42"')).toBe(4);
  });

  it.each(['fig-clock-13.webp', 'fig-shape-star.webp', 'fig-blocks-0.webp', 'clock-3.webp'])(
    'refuses %s',
    (name) => expect(() => figureSvg(name)).toThrow('Unknown figure'),
  );

  it('knows its own files', () => {
    expect(isFigure('fig-clock-3.webp')).toBe(true);
    expect(isFigure('apple.webp')).toBe(false);
  });
});
