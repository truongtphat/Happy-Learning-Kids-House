import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import sharp from 'sharp';

import { COLORING_DRAWINGS } from '../src/coloring-drawings';

const FOLDER = join(import.meta.dirname, '..', 'art-corner', 'pictures');

/** Lines only, on see-through paper. A changed drawing needs a new number in its file name. */
mkdirSync(FOLDER, { recursive: true });
for (const [name, svg] of Object.entries(COLORING_DRAWINGS)) {
  const { size } = await sharp(Buffer.from(svg))
    .webp({ quality: 80, alphaQuality: 80 })
    .toFile(join(FOLDER, `${name}-1.webp`));
  console.log(`${name}: ${Math.ceil(size / 1024)} KB`);
}
