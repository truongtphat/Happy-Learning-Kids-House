import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { ART_MAX_BYTES, ART_SIZE, toArtWebp } from './art-image';

async function pictureOnWhite(width: number, height: number): Promise<Buffer> {
  const square = await sharp({
    create: { width: 200, height: 200, channels: 3, background: { r: 200, g: 60, b: 60 } },
  })
    .png()
    .toBuffer();
  return sharp({
    create: { width, height, channels: 3, background: { r: 255, g: 255, b: 255 } },
  })
    .composite([{ input: square, gravity: 'centre' }])
    .png()
    .toBuffer();
}

async function alphaAt(webp: Buffer, x: number, y: number): Promise<number> {
  const { data, info } = await sharp(webp)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return data[(y * info.width + x) * info.channels + 3]!;
}

describe('toArtWebp', () => {
  it('makesSmallSquareWebp', async () => {
    const output = await toArtWebp(await pictureOnWhite(1024, 768), { coverWatermark: false });
    const { width, height, format } = await sharp(output).metadata();
    expect([width, height, format]).toEqual([ART_SIZE, ART_SIZE, 'webp']);
    expect(output.length).toBeLessThanOrEqual(ART_MAX_BYTES);
  });

  it('clearsBackgroundButKeepsSubject', async () => {
    const output = await toArtWebp(await pictureOnWhite(1024, 1024), { coverWatermark: false });
    expect(await alphaAt(output, 5, 5)).toBe(0);
    expect(await alphaAt(output, ART_SIZE / 2, ART_SIZE / 2)).toBe(255);
  });

  it('fillsFrameWithSubjectInsteadOfWideMargin', async () => {
    const output = await toArtWebp(await pictureOnWhite(1024, 1024), { coverWatermark: false });
    expect(await alphaAt(output, 30, 30)).toBe(255);
    expect(await alphaAt(output, 5, 5)).toBe(0);
  });

  it('coversWatermarkWhenAsked', async () => {
    const output = await toArtWebp(await pictureOnWhite(1024, 1024), { coverWatermark: true });
    expect((await sharp(output).metadata()).width).toBe(ART_SIZE);
  });
});
