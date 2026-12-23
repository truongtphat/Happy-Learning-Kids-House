import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { validateLessonPack } from '@dreamylearn/lesson-schema';
import sharp from 'sharp';

import { itemsOf } from '../src/art-needs';
import { figureSvg, isFigure } from '../src/figures';

const SEED_DIR = join(import.meta.dirname, '..', 'seed');

/** Draws the `fig-…` pictures the lessons name. Existing ones are kept unless --force is given. */
async function main(): Promise<void> {
  const force = process.argv.includes('--force');
  let drawn = 0;
  for (const lessonId of readdirSync(SEED_DIR)) {
    const lessonDir = join(SEED_DIR, lessonId);
    const lesson = validateLessonPack(
      JSON.parse(readFileSync(join(lessonDir, 'lesson.json'), 'utf8')),
    );
    if (!lesson.ok) throw new Error(`${lessonId}: ${lesson.errors.join('; ')}`);
    const names = lesson.value.activities
      .flatMap(itemsOf)
      .flatMap((item) => (item.image && isFigure(item.image) ? [item.image] : []));
    for (const name of new Set(names)) {
      const file = join(lessonDir, name);
      if (!force && existsSync(file)) continue;
      const picture = await sharp(Buffer.from(figureSvg(name)))
        .webp({ quality: 85 })
        .toBuffer();
      writeFileSync(file, picture);
      drawn += 1;
    }
  }
  console.log(`${drawn} figures drawn`);
}

await main();
