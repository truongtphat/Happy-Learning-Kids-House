import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import sharp from 'sharp';

import { coverWatermark } from './cover-watermark';
import { type ImageFormat, planOutputs, toAssetName } from './plan';

export type ImageSource = { format: ImageFormat; width: number; file: string };
export type ImageEntry = {
  name: string;
  width: number;
  height: number;
  sources: ImageSource[];
  placeholder: string;
};
export type ProcessImageOptions = { coverWatermark?: boolean };

const PLACEHOLDER_WIDTH = 16;

export async function processImage(
  sourcePath: string,
  sourceFileName: string,
  outDir: string,
  options: ProcessImageOptions = {},
): Promise<ImageEntry> {
  const input: string | Buffer = options.coverWatermark
    ? await coverWatermark(sourcePath)
    : sourcePath;
  // .rotate() applies the EXIF orientation; sharp drops all metadata unless asked to keep it.
  const { width = 0, height = 0 } = await sharp(input).rotate().metadata();
  const name = toAssetName(sourceFileName);
  await mkdir(outDir, { recursive: true });
  const sources: ImageSource[] = [];
  for (const output of planOutputs(name, width)) {
    const resized = sharp(input).rotate().resize({ width: output.width, withoutEnlargement: true });
    const encoded =
      output.format === 'avif' ? resized.avif({ quality: 50 }) : resized.webp({ quality: 75 });
    await encoded.toFile(join(outDir, output.fileName));
    sources.push({ format: output.format, width: output.width, file: output.fileName });
  }
  const placeholderBytes = await sharp(input)
    .rotate()
    .resize({ width: PLACEHOLDER_WIDTH })
    .blur()
    .webp({ quality: 40 })
    .toBuffer();
  return {
    name,
    width,
    height,
    sources,
    placeholder: `data:image/webp;base64,${placeholderBytes.toString('base64')}`,
  };
}
