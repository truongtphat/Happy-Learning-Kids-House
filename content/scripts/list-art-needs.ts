import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { type LessonPack, validateCatalog, validateLessonPack } from '@dreamylearn/lesson-schema';

import { type ArtNeed, collectArtNeeds } from '../src/art-needs';

const CONTENT_DIR = join(import.meta.dirname, '..');
const SEED_DIR = join(CONTENT_DIR, 'seed');
const CATALOG_FILE = join(CONTENT_DIR, 'catalog.json');

type ArtRow = { slug: string; symbol: string; label: string; lessons: string[] };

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

function loadLesson(lessonId: string): LessonPack {
  const result = validateLessonPack(readJson(join(SEED_DIR, lessonId, 'lesson.json')));
  if (!result.ok) throw new Error(`${lessonId}: ${result.errors.join('; ')}`);
  return result.value;
}

function groupBySlug(needs: ArtNeed[]): ArtRow[] {
  const rows = new Map<string, ArtRow>();
  for (const need of needs) {
    const row = rows.get(need.slug) ?? {
      slug: need.slug,
      symbol: need.symbol,
      label: need.label,
      lessons: [],
    };
    if (!row.lessons.includes(need.lessonId)) row.lessons.push(need.lessonId);
    rows.set(need.slug, row);
  }
  return [...rows.values()].sort((a, b) => a.slug.localeCompare(b.slug));
}

function printTable(rows: ArtRow[]): void {
  const lines = rows.map(
    (row) => `${row.slug}\t${row.symbol}\t${row.label}\t${row.lessons.join(',')}`,
  );
  console.log(['slug\tsymbol\tlabel\tlessons', ...lines].join('\n'));
}

const lessonIds = loadCatalogLessonIds();
const needs = lessonIds.flatMap((lessonId) => collectArtNeeds(loadLesson(lessonId)));
const rows = groupBySlug(needs);
const lessonsWithNeeds = new Set(needs.map((need) => need.lessonId)).size;

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  printTable(rows);
  console.log(`\n${rows.length} pictures needed in ${lessonsWithNeeds} lessons`);
}
