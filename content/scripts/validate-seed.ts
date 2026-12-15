import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { validateLessonPack } from '@dreamylearn/lesson-schema';

const SEED_DIR = join(import.meta.dirname, '..', 'seed');
const lessonFolders = readdirSync(SEED_DIR, { withFileTypes: true }).filter((entry) =>
  entry.isDirectory(),
);
let failures = 0;
for (const folder of lessonFolders) {
  const file = join(SEED_DIR, folder.name, 'lesson.json');
  const result = validateLessonPack(JSON.parse(readFileSync(file, 'utf8')));
  if (!result.ok) {
    failures += 1;
    console.error(`✗ ${folder.name}\n  ${result.errors.join('\n  ')}`);
  }
}
if (failures > 0) process.exit(1);
console.log(`OK: ${lessonFolders.length} lessons valid`);
