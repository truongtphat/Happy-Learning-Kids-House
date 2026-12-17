---
category: delivery
title: "M2-25 Catalog queries and pack file selection"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
id: M2-25
milestone: M2
feature: M2-FA
type: build
wave: 3
depends_on: [M2-22]
model: haiku
owns: [packages/lesson-schema/src/catalog-queries.ts, packages/lesson-schema/src/catalog-queries.test.ts, packages/lesson-schema/src/select-pack-files.ts, packages/lesson-schema/src/select-pack-files.test.ts, packages/lesson-schema/src/index.ts]
---

# M2-25 Catalog queries and pack file selection

## Goal
Pure helpers on the catalog and manifest types (M2-22), shared by the kids app now and the CMS later:
- find an island or a lesson, list an island's lessons in path order, the lessons after one (for prefetch), and the first lesson a child hasn't finished ("you are here");
- choose which pack files a device downloads: everything except audio, plus audio only for the languages it needs and **one voice per language** (manifest rule: download only the needed variants).

## Files
| File | Purpose |
|---|---|
| `packages/lesson-schema/src/catalog-queries.ts` + `.test.ts` | Catalog helpers |
| `packages/lesson-schema/src/select-pack-files.ts` + `.test.ts` | `selectPackFiles`, `packBytes` |
| `packages/lesson-schema/src/index.ts` | Export them |

## Steps
1. **`catalog-queries.ts`**
```ts
import type { Catalog, CatalogIsland, LessonRef, Level } from './catalog';
import type { IslandId } from './lesson-pack';

export type LessonLocation = { island: CatalogIsland; level: Level; lesson: LessonRef };

export function findIsland(catalog: Catalog, islandId: string): CatalogIsland | undefined {
  return catalog.islands.find((island) => island.id === islandId);
}

/** All lessons of an island in path order (levels in order, lessons in order). */
export function islandLessons(island: CatalogIsland): LessonRef[] {
  return island.levels.flatMap((level) => level.lessons);
}

export function findLesson(catalog: Catalog, lessonId: string): LessonLocation | undefined {
  for (const island of catalog.islands) {
    for (const level of island.levels) {
      const lesson = level.lessons.find((candidate) => candidate.lessonId === lessonId);
      if (lesson) return { island, level, lesson };
    }
  }
  return undefined;
}

/** The lessons after `lessonId` on the same island, at most `count` (for prefetch). */
export function nextLessons(catalog: Catalog, lessonId: string, count: number): LessonRef[] {
  const location = findLesson(catalog, lessonId);
  if (!location) return [];
  const lessons = islandLessons(location.island);
  const index = lessons.findIndex((lesson) => lesson.lessonId === lessonId);
  return lessons.slice(index + 1, index + 1 + count);
}

/** "You are here": the first lesson not finished yet; undefined when all are finished. */
export function firstUnfinishedLesson(
  island: CatalogIsland,
  isFinished: (lessonId: string) => boolean,
): LessonRef | undefined {
  return islandLessons(island).find((lesson) => !isFinished(lesson.lessonId));
}

export function liveIslandIds(catalog: Catalog): IslandId[] {
  return catalog.islands.filter((island) => island.status === 'live').map((island) => island.id);
}
```
2. **`select-pack-files.ts`**
```ts
import type { Language, PackFile, PackManifest } from './pack-manifest';

/** Picks one voice from those available for a language (the app applies its fallback order). */
export type PickVoice = (language: Language, voiceIds: string[]) => string | undefined;

export function selectPackFiles(manifest: PackManifest, languages: Language[], pickVoice: PickVoice): PackFile[] {
  const chosenVoice = new Map<Language, string>();
  for (const language of new Set(languages)) {
    const voiceIds = [
      ...new Set(
        manifest.files
          .filter((file) => file.kind === 'audio' && file.lang === language && file.voiceId)
          .map((file) => file.voiceId as string),
      ),
    ];
    const voice = voiceIds.length > 0 ? pickVoice(language, voiceIds) : undefined;
    if (voice) chosenVoice.set(language, voice);
  }
  return manifest.files.filter(
    (file) => file.kind !== 'audio' || (file.lang !== undefined && chosenVoice.get(file.lang) === file.voiceId),
  );
}

export function packBytes(files: PackFile[]): number {
  return files.reduce((total, file) => total + file.bytes, 0);
}
```
3. **`index.ts`**: export `findIsland`, `islandLessons`, `findLesson`, `nextLessons`, `firstUnfinishedLesson`, `liveIslandIds`, `selectPackFiles`, `packBytes` and the types `LessonLocation`, `PickVoice`.

## Tests to write (don't run; gate M2-TA runs them)
Use `buildCatalog()` and `buildManifest()` from `./testing/build-catalog`.
| Test file | Test name | Asserts |
|---|---|---|
| `catalog-queries.test.ts` | `finds an island` | `findIsland(c, 'math')?.id` → `'math'`; `'moon'` → `undefined` |
| | `lists lessons in path order` | `islandLessons(language).map(l => l.lessonId)` → `['lang-letters-01', 'lang-letters-02']` |
| | `finds a lesson with its island and level` | `findLesson(c, 'lang-letters-02')` → island `language`, level `lang-l1` |
| | `next lessons stay on the island` | `nextLessons(c, 'lang-letters-01', 2)` → `['lang-letters-02']`; last lesson → `[]`; unknown → `[]` |
| | `you are here is the first unfinished lesson` | `isFinished` true for `lang-letters-01` → `lang-letters-02`; all finished → `undefined` |
| | `lists live islands` | `liveIslandIds(c)` → `['language', 'math']` |
| `select-pack-files.test.ts` | `keeps the lesson and images` | languages `[]` → paths `['lesson.json', 'cat.webp']` |
| | `one voice per language` | languages `['en']`, `pickVoice` returns `'voice-jack-us'` → includes `a1-prompt-en-jack.webm`, not the Emma or Vietnamese file |
| | `both languages when needed` | languages `['en', 'vi']`, picker returns the first id → Emma + Lan files |
| | `no audio when no voice is picked` | picker returns `undefined` → no audio files |
| | `adds up bytes` | `packBytes` of the en-Emma selection → `1200 + 5000 + 8000` |

## Static checks (all must pass)
- `pnpm --filter @dreamylearn/lesson-schema typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Fetching and caching (M2-03), voice preferences (the app passes `pickVoice`).

## Report (filled in by the sub-agent)
- **Summary:** Added pure catalog helpers (`findIsland`, `islandLessons`, `findLesson`, `nextLessons`, `firstUnfinishedLesson`, `liveIslandIds`) and pack file selection (`selectPackFiles`, `packBytes`), exported from the package index. Tests written per the card table; not run (gate M2-TA).
- **Files changed:** `packages/lesson-schema/src/catalog-queries.ts`, `catalog-queries.test.ts`, `select-pack-files.ts`, `select-pack-files.test.ts`, `packages/lesson-schema/src/index.ts`, this card.
- **Static checks + results:**
  - `pnpm --filter @dreamylearn/lesson-schema typecheck`: exit 0
  - `pnpm lint`: exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not touched)
  - `pnpm format:check`: exit 0
- **Deviations from the card:** none.
- **Notes for the next agent:** `index.ts` exports were sorted by `eslint --fix` (simple-import-sort/exports).
