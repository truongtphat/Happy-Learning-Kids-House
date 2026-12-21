import { coverWatermark } from '@dreamylearn/image-pipeline/cover-watermark';
import sharp from 'sharp';

export const ART_SIZE = 512;
export const ART_MAX_BYTES = 25 * 1024;
const QUALITIES = [85, 75, 65, 55, 45, 35];
const BACKGROUND_TOLERANCE = 12;
const FRAME_MARGIN_PX = 20;
const CHANNELS = 4;

type Rgba = { data: Buffer; width: number; height: number };

function isBackground(data: Buffer, offset: number, reference: number[]): boolean {
  return reference.every(
    (value, channel) => Math.abs(data[offset + channel]! - value) <= BACKGROUND_TOLERANCE,
  );
}

// Clears the plain backdrop by flood-filling inward from the edges, so colors inside the subject stay.
export function clearEdgeBackground({ data, width, height }: Rgba): Buffer {
  const result = Buffer.from(data);
  const reference = [data[0]!, data[1]!, data[2]!];
  const visited = new Uint8Array(width * height);
  const pending: number[] = [];

  const visit = (x: number, y: number): void => {
    const index = y * width + x;
    if (x < 0 || y < 0 || x >= width || y >= height || visited[index]) return;
    visited[index] = 1;
    if (!isBackground(result, index * CHANNELS, reference)) return;
    result[index * CHANNELS + 3] = 0;
    pending.push(x, y);
  };

  for (let x = 0; x < width; x += 1) {
    visit(x, 0);
    visit(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    visit(0, y);
    visit(width - 1, y);
  }
  while (pending.length > 0) {
    const y = pending.pop()!;
    const x = pending.pop()!;
    visit(x + 1, y);
    visit(x - 1, y);
    visit(x, y + 1);
    visit(x, y - 1);
  }
  return result;
}

async function fillFrame(cleared: Buffer, width: number, height: number): Promise<Buffer> {
  const subject = await sharp(cleared, { raw: { width, height, channels: 4 } })
    .trim()
    .png()
    .toBuffer();
  const inner = ART_SIZE - 2 * FRAME_MARGIN_PX;
  return sharp(subject)
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({
      top: FRAME_MARGIN_PX,
      bottom: FRAME_MARGIN_PX,
      left: FRAME_MARGIN_PX,
      right: FRAME_MARGIN_PX,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
}

export type ArtOptions = { coverWatermark: boolean };

export async function toArtWebp(source: Buffer, options: ArtOptions): Promise<Buffer> {
  const clean = options.coverWatermark ? await coverWatermark(source) : source;
  const { data, info } = await sharp(clean)
    .resize(ART_SIZE, ART_SIZE, { fit: 'cover' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const cleared = clearEdgeBackground({ data, width: info.width, height: info.height });
  const picture = sharp(await fillFrame(cleared, info.width, info.height));

  for (const quality of QUALITIES) {
    const output = await picture.clone().webp({ quality, alphaQuality: quality }).toBuffer();
    if (output.length <= ART_MAX_BYTES) return output;
  }
  throw new Error(`Cannot fit ${ART_SIZE}px art under ${ART_MAX_BYTES} bytes`);
}
