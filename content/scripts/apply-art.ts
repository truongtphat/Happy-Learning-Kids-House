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

function copyArt(lessonId: string, fileNames: string[]): number {
  let refreshed = 0;
  for (const fileName of fileNames) {
    const source = join(ART_DIR, fileName);
    const target = join(SEED_DIR, lessonId, fileName);
    if (existsSync(target) && readFileSync(source).equals(readFileSync(target))) continue;
    copyFileSync(source, target);
    refreshed += 1;
  }
  return refreshed;
}

const artFiles = loadArtFiles();
const availableSlugs = new Set(artFiles.map((name) => name.slice(0, -ART_EXTENSION.length)));
const referencedImages = new Set<string>();
let appliedImages = 0;
let refreshedImages = 0;
let changedLessons = 0;

for (const lessonId of loadCatalogLessonIds()) {
  const { lesson, used } = applyArt(loadLesson(lessonId), availableSlugs);
  const images = imagesIn(lesson);
  images.forEach((image) => referencedImages.add(image));

  if (used.length > 0) {
    writeLesson(lessonId, lesson);
    appliedImages += used.length;
    changedLessons += 1;
  }
  const available = [...new Set(images)].filter((image) => artFiles.includes(image));
  refreshedImages += copyArt(lessonId, available);
}

console.log(
  `applied ${appliedImages} images in ${changedLessons} lessons; copied ${refreshedImages} new or changed files`,
);
for (const fileName of artFiles) {
  if (!referencedImages.has(fileName)) console.log(`unused: ${fileName}`);
}
