import { coverWatermark } from '@dreamylearn/image-pipeline/cover-watermark';
import sharp from 'sharp';

export const ART_SIZE = 512;
export const ART_MAX_BYTES = 25 * 1024;
const QUALITIES = [85, 75, 65, 55, 45, 35];

export async function toArtWebp(source: Buffer): Promise<Buffer> {
  const clean = await coverWatermark(source);
  const square = sharp(clean).resize(ART_SIZE, ART_SIZE, { fit: 'cover' });
  for (const quality of QUALITIES) {
    const output = await square.clone().webp({ quality }).toBuffer();
    if (output.length <= ART_MAX_BYTES) return output;
  }
  throw new Error(`Cannot fit ${ART_SIZE}px art under ${ART_MAX_BYTES} bytes`);
}
