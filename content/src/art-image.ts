import { coverWatermark } from '@dreamylearn/image-pipeline/cover-watermark';
import sharp from 'sharp';

export const ART_SIZE = 512;
export const ART_MAX_BYTES = 25 * 1024;
const QUALITIES = [85, 75, 65, 55, 45, 35];
const BACKGROUND_TOLERANCE = 16;
const FRAME_MARGIN_PX = 20;
const SPECK_MAX_PIXELS = 60;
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

function collectIsland(
  { data, width, height }: Rgba,
  start: number,
  visited: Uint8Array,
): number[] {
  const island = [start];
  visited[start] = 1;
  for (const index of island) {
    const x = index % width;
    const neighbors = [
      x > 0 ? index - 1 : -1,
      x < width - 1 ? index + 1 : -1,
      index - width,
      index + width,
    ];
    for (const next of neighbors) {
      if (next < 0 || next >= width * height || visited[next]) continue;
      if (data[next * CHANNELS + 3] === 0) continue;
      visited[next] = 1;
      island.push(next);
    }
  }
  return island;
}

// Paper grain and uneven white leave tiny detached bits behind after the flood fill.
export function clearSpecks(image: Rgba): Buffer {
  const result = Buffer.from(image.data);
  const visited = new Uint8Array(image.width * image.height);
  for (let start = 0; start < visited.length; start += 1) {
    if (visited[start] || image.data[start * CHANNELS + 3] === 0) continue;
    const island = collectIsland(image, start, visited);
    if (island.length > SPECK_MAX_PIXELS) continue;
    for (const index of island) result[index * CHANNELS + 3] = 0;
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
    .resize(ART_SIZE, ART_SIZE, { fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const size = { width: info.width, height: info.height };
  const cleared = clearSpecks({ data: clearEdgeBackground({ data, ...size }), ...size });
  const picture = sharp(await fillFrame(cleared, info.width, info.height));

  for (const quality of QUALITIES) {
    const output = await picture.clone().webp({ quality, alphaQuality: quality }).toBuffer();
    if (output.length <= ART_MAX_BYTES) return output;
  }
  throw new Error(`Cannot fit ${ART_SIZE}px art under ${ART_MAX_BYTES} bytes`);
}
