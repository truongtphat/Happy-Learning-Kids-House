import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { ART_MAX_BYTES, ART_SIZE, toArtWebp } from './art-image';

async function sample(width: number, height: number): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: { r: 250, g: 247, b: 242 } },
  })
    .png()
    .toBuffer();
}

describe('toArtWebp', () => {
  it('makesSmallSquareWebp', async () => {
    const output = await toArtWebp(await sample(1024, 768));
    const { width, height, format } = await sharp(output).metadata();
    expect([width, height, format]).toEqual([ART_SIZE, ART_SIZE, 'webp']);
    expect(output.length).toBeLessThanOrEqual(ART_MAX_BYTES);
  });
});
