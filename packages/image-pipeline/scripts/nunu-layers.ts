import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import sharp from 'sharp';

import { findBackpack, findScarf, grayLayer, type Outline, type Pixels } from '../src/nunu-layers';

const USAGE =
  'Usage: pnpm --filter @dreamylearn/image-pipeline nunu-layers <artDir> <pose> [more poses]';
const OUTLINES_FILE = join(import.meta.dirname, '..', 'nunu-outlines.json');

async function readPixels(file: string): Promise<Pixels> {
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

async function writeLayer({ data, width, height }: Pixels, file: string): Promise<void> {
  const { size } = await sharp(data, { raw: { width, height, channels: 4 } })
    .webp({ quality: 85 })
    .toFile(file);
  console.log(`${file}: ${(size / 1024).toFixed(1)} KB`);
}

async function main(): Promise<void> {
  const [artArgument, ...poses] = process.argv.slice(2);
  if (!artArgument || poses.length === 0) throw new Error(USAGE);
  const artDir = resolve(process.env.INIT_CWD ?? process.cwd(), artArgument);
  const outlines = JSON.parse(await readFile(OUTLINES_FILE, 'utf8')) as Record<string, Outline>;
  for (const pose of poses) {
    const outline = outlines[pose];
    if (!outline) throw new Error(`${pose}: no scarf outline in nunu-outlines.json`);
    const pixels = await readPixels(join(artDir, `${pose}-v1.webp`));
    await writeLayer(
      grayLayer(pixels, findScarf(pixels, outline)),
      join(artDir, `${pose}-scarf-v1.webp`),
    );
    await writeLayer(
      grayLayer(pixels, findBackpack(pixels)),
      join(artDir, `${pose}-backpack-v1.webp`),
    );
  }
}

main().catch((error: unknown) => {
  console.error((error as Error).message);
  process.exitCode = 1;
});
