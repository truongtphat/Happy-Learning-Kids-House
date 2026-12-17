import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { coverWatermark, watermarkBox } from './cover-watermark';

describe('cover-watermark', () => {
  it('box is the bottom-right square', () => {
    expect(watermarkBox(2000, 1000)).toEqual({ left: 1880, top: 880, width: 120, height: 120 });
  });

  it('covers a corner mark with the background', async () => {
    sharp.cache(false);
    const background = { r: 127, g: 166, b: 196 };
    const mark = await sharp({
      create: { width: 10, height: 10, channels: 3, background: { r: 255, g: 255, b: 255 } },
    })
      .png()
      .toBuffer();
    const source = await sharp({
      create: { width: 400, height: 200, channels: 3, background },
    })
      .composite([{ input: mark, left: 380, top: 180 }])
      .png()
      .toBuffer();

    const result = await coverWatermark(source);
    const pixel = await sharp(result)
      .extract({ left: 385, top: 185, width: 1, height: 1 })
      .raw()
      .toBuffer();
    expect(pixel[0]).toBeGreaterThanOrEqual(background.r - 3);
    expect(pixel[0]).toBeLessThanOrEqual(background.r + 3);
    expect(pixel[1]).toBeGreaterThanOrEqual(background.g - 3);
    expect(pixel[1]).toBeLessThanOrEqual(background.g + 3);
    expect(pixel[2]).toBeGreaterThanOrEqual(background.b - 3);
    expect(pixel[2]).toBeLessThanOrEqual(background.b + 3);
  });

  it('keeps the size', async () => {
    const source = await sharp({
      create: { width: 400, height: 200, channels: 3, background: { r: 1, g: 2, b: 3 } },
    })
      .png()
      .toBuffer();
    const result = await coverWatermark(source);
    const metadata = await sharp(result).metadata();
    expect([metadata.width, metadata.height]).toEqual([400, 200]);
  });
});
