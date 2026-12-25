import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { type Catalog, validateCatalog, validateLessonPack } from '@dreamylearn/lesson-schema';

import { readArtCorner } from '../src/art-corner';
import { catalogScenes, readScene } from '../src/scenes';

const CONTENT_DIR = join(import.meta.dirname, '..');
const SEED_DIR = join(CONTENT_DIR, 'seed');
const SCENES_DIR = join(CONTENT_DIR, 'scenes');
const CATALOG_FILE = join(CONTENT_DIR, 'catalog.json');
const MAX_LESSON_BYTES = 800 * 1024;
const MAX_ESTIMATED_MINUTES = 5;
const MIN_ACTIVITIES = 3;
const MAX_ACTIVITIES = 6;

function loadJson(file: string, problems: string[]): unknown {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    problems.push(`✗ ${file}: ${(error as Error).message}`);
    return undefined;
  }
}

function checkLesson(
  lessonId: string,
  catalogIsland: string,
  levelLanguage: string | undefined,
  problems: string[],
): void {
  const file = join(SEED_DIR, lessonId, 'lesson.json');
  if (!existsSync(file)) {
    problems.push(`✗ ${lessonId}: missing seed/${lessonId}/lesson.json`);
    return;
  }
  if (statSync(file).size > MAX_LESSON_BYTES) {
    problems.push(`✗ ${lessonId}: lesson.json is over 800 KB`);
  }
  const json = loadJson(file, problems);
  if (json === undefined) return;

  const result = validateLessonPack(json);
  if (!result.ok) {
    problems.push(...result.errors.map((error) => `✗ ${lessonId}: ${error}`));
    return;
  }
  const pack = result.value;
  if (pack.lessonId !== lessonId) {
    problems.push(`✗ ${lessonId}: lessonId is "${pack.lessonId}"`);
  }
  if (pack.island !== catalogIsland) {
    problems.push(`✗ ${lessonId}: island is "${pack.island}", catalog says "${catalogIsland}"`);
  }
  if (pack.contentLanguage !== levelLanguage) {
    problems.push(
      `✗ ${lessonId}: contentLanguage is "${pack.contentLanguage}", its level says "${levelLanguage}"`,
    );
  }
  if (pack.estimatedMinutes > MAX_ESTIMATED_MINUTES) {
    problems.push(
      `✗ ${lessonId}: estimatedMinutes ${pack.estimatedMinutes} is over ${MAX_ESTIMATED_MINUTES}`,
    );
  }
  const activityCount = pack.activities.length;
  if (activityCount < MIN_ACTIVITIES || activityCount > MAX_ACTIVITIES) {
    problems.push(
      `✗ ${lessonId}: has ${activityCount} activities, needs ${MIN_ACTIVITIES} to ${MAX_ACTIVITIES}`,
    );
  }
}

function checkScenes(catalog: Catalog, problems: string[]): number {
  try {
    const sceneIds = catalogScenes(catalog).map((ref) => ref.sceneId);
    for (const sceneId of sceneIds) readScene(CONTENT_DIR, sceneId);
    for (const folder of readdirSync(SCENES_DIR)) {
      if (!sceneIds.includes(folder)) {
        problems.push(`✗ scenes/${folder}: not used in catalog.json`);
      }
    }
    return sceneIds.length;
  } catch (error) {
    problems.push(`✗ ${(error as Error).message}`);
    return 0;
  }
}

function checkArtCorner(problems: string[]): number {
  try {
    return readArtCorner(CONTENT_DIR).pictures.length;
  } catch (error) {
    problems.push(`✗ ${(error as Error).message}`);
    return 0;
  }
}

const problems: string[] = [];
const catalogJson = loadJson(CATALOG_FILE, problems);
const catalogResult = catalogJson === undefined ? undefined : validateCatalog(catalogJson);

if (catalogResult && !catalogResult.ok) {
  problems.push(...catalogResult.errors.map((error) => `✗ catalog.json: ${error}`));
}

if (catalogResult?.ok) {
  const catalogLessons = catalogResult.value.islands.flatMap((island) =>
    island.levels.flatMap((level) =>
      level.lessons.map((lesson) => ({
        lessonId: lesson.lessonId,
        island: island.id,
        language: level.contentLanguage,
      })),
    ),
  );
  for (const lesson of catalogLessons) {
    checkLesson(lesson.lessonId, lesson.island, lesson.language, problems);
  }

  const catalogIds = new Set(catalogLessons.map((lesson) => lesson.lessonId));
  const seedFolders = readdirSync(SEED_DIR, { withFileTypes: true }).filter((entry) =>
    entry.isDirectory(),
  );
  for (const folder of seedFolders) {
    if (!catalogIds.has(folder.name)) {
      problems.push(`✗ seed/${folder.name}: not listed in catalog.json`);
    }
  }

  const sceneCount = checkScenes(catalogResult.value, problems);
  const pictureCount = checkArtCorner(problems);
  if (problems.length === 0) {
    console.log(
      `OK: ${catalogLessons.length} lessons, ${sceneCount} scenes and ${pictureCount} coloring pictures valid, catalog valid`,
    );
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
