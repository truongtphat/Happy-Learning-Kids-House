import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { type ArtCorner, validateArtCorner } from '@dreamylearn/lesson-schema';

export const MAX_COLORING_PICTURE_BYTES = 100 * 1024;

const FOLDER = 'art-corner';
const FILE = 'art-corner.json';

export function hasArtCorner(contentDir: string): boolean {
  return existsSync(join(contentDir, FOLDER, FILE));
}

/** Reads `art-corner/` and throws when a picture is missing, unused or too large. */
export function readArtCorner(contentDir: string): ArtCorner {
  const fail = (problem: string): never => {
    throw new Error(`art-corner: ${problem}`);
  };
  if (!hasArtCorner(contentDir)) fail(`missing ${FILE}`);
  const result = validateArtCorner(
    JSON.parse(readFileSync(join(contentDir, FOLDER, FILE), 'utf8')),
  );
  if (!result.ok) return fail(result.errors.join('; '));

  const folder = join(contentDir, FOLDER, 'pictures');
  const files = existsSync(folder) ? readdirSync(folder) : [];
  const images = result.value.pictures.map((picture) => picture.image);
  for (const image of images) {
    if (!files.includes(image)) fail(`missing picture ${image}`);
    const { size } = statSync(join(folder, image));
    if (size > MAX_COLORING_PICTURE_BYTES) {
      fail(
        `${image} is ${Math.ceil(size / 1024)} KB, over ${MAX_COLORING_PICTURE_BYTES / 1024} KB`,
      );
    }
  }
  for (const file of files) if (!images.includes(file)) fail(`unused file ${file}`);
  return result.value;
}

/** Writes `packs/art-corner/` and returns the number of files. */
export function writeArtCorner(contentDir: string, outDir: string): number {
  const artCorner = readArtCorner(contentDir);
  const target = join(outDir, FOLDER);
  mkdirSync(target, { recursive: true });
  for (const { image } of artCorner.pictures) {
    writeFileSync(join(target, image), readFileSync(join(contentDir, FOLDER, 'pictures', image)));
  }
  writeFileSync(join(target, FILE), JSON.stringify(artCorner));
  return artCorner.pictures.length + 1;
}
