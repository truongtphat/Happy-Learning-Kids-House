import { describe, expect, it } from 'vitest';

import { isSourceImage, planOutputs, planWidths, toAssetName } from './plan';

describe('plan', () => {
  it('makes kebab-case asset names', () => {
    expect(toAssetName('World Map_v2.PNG')).toBe('world-map-v2');
  });

  it('rejects names with no letters or digits', () => {
    expect(() => toAssetName('__.png')).toThrow();
  });

  it('recognises source images', () => {
    expect(isSourceImage('a.png')).toBe(true);
    expect(isSourceImage('b.JPG')).toBe(true);
    expect(isSourceImage('c.jpeg')).toBe(true);
    expect(isSourceImage('d.gif')).toBe(false);
    expect(isSourceImage('e.webp')).toBe(false);
  });

  it('never upscales', () => {
    expect(planWidths(2000)).toEqual([480, 960, 1600]);
    expect(planWidths(1600)).toEqual([480, 960, 1600]);
    expect(planWidths(1000)).toEqual([480, 960, 1000]);
    expect(planWidths(960)).toEqual([480, 960]);
    expect(planWidths(300)).toEqual([300]);
  });

  it('plans both formats per width', () => {
    const outputs = planOutputs('map', 2000);
    expect(outputs).toHaveLength(6);
    expect(outputs[0]).toEqual({ width: 480, format: 'avif', fileName: 'map-480.avif' });
  });
});
