import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { type LessonPack, validateCatalog, validateLessonPack } from '@dreamylearn/lesson-schema';

import { applyArt, imagesIn } from '../src/apply-art';

const CONTENT_DIR = join(import.meta.dirname, '..');
const ART_DIR = join(CONTENT_DIR, 'art');
const SEED_DIR = join(CONTENT_DIR, 'seed');
const CATALOG_FILE = join(CONTENT_DIR, 'catalog.json');
const ART_EXTENSION = '.webp';

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(file, 'utf8'));
}

function loadCatalogLessonIds(): string[] {
  const result = validateCatalog(readJson(CATALOG_FILE));
  if (!result.ok) throw new Error(`catalog.json: ${result.errors.join('; ')}`);
  return result.value.islands.flatMap((island) =>
    island.levels.flatMap((level) => level.lessons.map((lesson) => lesson.lessonId)),
  );
}

function loadArtFiles(): string[] {
  if (!existsSync(ART_DIR)) return [];
  return readdirSync(ART_DIR)
    .filter((name) => name.endsWith(ART_EXTENSION))
    .sort();
}

function loadLesson(lessonId: string): LessonPack {
  const result = validateLessonPack(readJson(join(SEED_DIR, lessonId, 'lesson.json')));
  if (!result.ok) throw new Error(`${lessonId}: ${result.errors.join('; ')}`);
  return result.value;
}

function writeLesson(lessonId: string, lesson: LessonPack): void {
  const file = join(SEED_DIR, lessonId, 'lesson.json');
  writeFileSync(file, `${JSON.stringify(lesson, null, 2)}\n`);
}

function copyArt(lessonId: string, fileNames: string[]): void {
  for (const fileName of fileNames) {
    copyFileSync(join(ART_DIR, fileName), join(SEED_DIR, lessonId, fileName));
  }
}

const artFiles = loadArtFiles();
const availableSlugs = new Set(artFiles.map((name) => name.slice(0, -ART_EXTENSION.length)));
const referencedImages = new Set<string>();
let appliedImages = 0;
let changedLessons = 0;

for (const lessonId of loadCatalogLessonIds()) {
  const { lesson, used } = applyArt(loadLesson(lessonId), availableSlugs);
  imagesIn(lesson).forEach((image) => referencedImages.add(image));
  if (used.length === 0) continue;

  const imageFiles = used.map((slug) => `${slug}${ART_EXTENSION}`);
  writeLesson(lessonId, lesson);
  copyArt(lessonId, imageFiles);
  appliedImages += imageFiles.length;
  changedLessons += 1;
}

console.log(`applied ${appliedImages} images in ${changedLessons} lessons`);
for (const fileName of artFiles) {
  if (!referencedImages.has(fileName)) console.log(`unused: ${fileName}`);
}
