---
category: delivery
title: "M2-22 Pack manifest, catalog and voice schemas"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
  - 03-content/audio-and-voices.md
id: M2-22
milestone: M2
feature: M2-FA
type: build
wave: 2
depends_on: [M2-01]
model: haiku
owns: [packages/lesson-schema/src/pack-manifest.ts, packages/lesson-schema/src/catalog.ts, packages/lesson-schema/src/voice.ts, packages/lesson-schema/src/validate.ts, packages/lesson-schema/src/index.ts, packages/lesson-schema/src/manifest-catalog.test.ts, packages/lesson-schema/src/testing/build-catalog.ts, packages/lesson-schema/src/testing/build-lesson-pack.ts, packages/lesson-schema/package.json]
---

# M2-22 Pack manifest, catalog and voice schemas

## Goal
Zod schemas and validators for the two files the player reads besides `lesson.json`: the per-pack **manifest** (which files exist, per language and voice) and the **catalog** (islands → levels → lessons, in map order), plus the **voice** shape. Formats: [lesson pack format, "Pack manifest and catalog"](../../../03-content/lesson-pack-format.md#pack-manifest-and-catalog). File paths are flat names, which blocks path traversal (`../`).

## Files
| File | Purpose |
|---|---|
| `src/pack-manifest.ts` | `packFileSchema`, `packManifestSchema` |
| `src/catalog.ts` | `lessonRefSchema`, `levelSchema`, `catalogIslandSchema`, `catalogSchema` |
| `src/voice.ts` | `voiceSchema` |
| `src/validate.ts` | `validateManifest`, `validateCatalog` (shared helper) |
| `src/index.ts` | Exports |
| `src/testing/build-catalog.ts` | `buildCatalog()`, `buildManifest()` fixtures |
| `src/manifest-catalog.test.ts` | Tests |
| `package.json` | `./testing` export also exposes the new fixtures (see step 6) |

All under `packages/lesson-schema/`.

## Steps
1. **`pack-manifest.ts`**
```ts
import { z } from 'zod';

// Flat file names only: no folders, no "..", so a manifest can't point outside its pack.
export const packFilePathSchema = z.string().regex(/^[a-z0-9][a-z0-9._-]*$/i, 'must be a flat file name');
export const languageSchema = z.enum(['en', 'vi']);

export const packFileSchema = z.object({
  path: packFilePathSchema,
  bytes: z.number().int().min(0),
  kind: z.enum(['lesson', 'image', 'audio']),
  lang: languageSchema.optional(),
  voiceId: z.string().min(1).optional(),
});

export const packManifestSchema = z
  .object({
    schemaVersion: z.literal(1),
    lessonId: z.string().min(1),
    version: z.number().int().min(1),
    files: z.array(packFileSchema).min(1),
  })
  .superRefine((manifest, ctx) => {
    const lessonFiles = manifest.files.filter((file) => file.kind === 'lesson');
    if (lessonFiles.length !== 1 || lessonFiles[0]?.path !== 'lesson.json') {
      ctx.addIssue({ code: 'custom', path: ['files'], message: 'must list exactly one lesson.json' });
    }
    const seen = new Set<string>();
    manifest.files.forEach((file, index) => {
      if (seen.has(file.path)) {
        ctx.addIssue({ code: 'custom', path: ['files', index, 'path'], message: 'duplicate file path' });
      }
      seen.add(file.path);
      if (file.kind === 'audio' && (!file.lang || !file.voiceId)) {
        ctx.addIssue({ code: 'custom', path: ['files', index], message: 'audio needs lang and voiceId' });
      }
    });
  });

export type Language = z.infer<typeof languageSchema>;
export type PackFile = z.infer<typeof packFileSchema>;
export type PackManifest = z.infer<typeof packManifestSchema>;
```
2. **`catalog.ts`**
```ts
import { z } from 'zod';

import { islandIdSchema } from './lesson-pack';
import { localizedTextSchema } from './localized-text';

export const lessonRefSchema = z.object({
  lessonId: z.string().min(1),
  version: z.number().int().min(1),
  title: localizedTextSchema,
});
export const levelSchema = z.object({
  id: z.string().min(1),
  title: localizedTextSchema,
  lessons: z.array(lessonRefSchema).min(1),
});
export const catalogIslandSchema = z.object({
  id: islandIdSchema,
  status: z.enum(['live', 'coming_soon']),
  levels: z.array(levelSchema),
});
export const catalogSchema = z
  .object({ schemaVersion: z.literal(1), islands: z.array(catalogIslandSchema).min(1) })
  .superRefine((catalog, ctx) => {
    // add issues for: a repeated island id ('duplicate island'), a live island with no levels
    // ('live island needs a level'), a lessonId used twice anywhere ('duplicate lesson'),
    // a level id used twice within one island ('duplicate level').
  });

export type LessonRef = z.infer<typeof lessonRefSchema>;
export type Level = z.infer<typeof levelSchema>;
export type CatalogIsland = z.infer<typeof catalogIslandSchema>;
export type Catalog = z.infer<typeof catalogSchema>;
```
   Fill in the `superRefine` with those four checks; each issue's `path` points at the offending element (e.g. `['islands', i, 'levels', j, 'lessons', k, 'lessonId']`).
3. **`voice.ts`**
```ts
import { z } from 'zod';

import { languageSchema } from './pack-manifest';

export const voiceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  language: languageSchema,
  accent: z.enum(['en-US', 'en-GB', 'vi-VN']),
  kind: z.enum(['human', 'tts']),
});
export type Voice = z.infer<typeof voiceSchema>;
```
4. **`validate.ts`**: add a generic helper and two validators; keep `validateLessonPack`'s behavior and its `ValidationResult` type for lesson packs:
```ts
export type Validated<T> = { ok: true; value: T } | { ok: false; errors: string[] };

function validateWith<T>(schema: z.ZodType<T>, data: unknown): Validated<T> {
  const result = schema.safeParse(data);
  if (result.success) return { ok: true, value: result.data };
  return { ok: false, errors: result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`) };
}

export type ValidationResult = Validated<LessonPack>;
export const validateLessonPack = (data: unknown): ValidationResult => validateWith(lessonPackSchema, data);
export const validateManifest = (data: unknown): Validated<PackManifest> => validateWith(packManifestSchema, data);
export const validateCatalog = (data: unknown): Validated<Catalog> => validateWith(catalogSchema, data);
```
5. **`index.ts`**: add exports for every new schema, type, `Validated`, `validateManifest`, `validateCatalog` (sort with `eslint --fix`).
6. **`testing/build-catalog.ts`**: `buildCatalog(overrides?: Partial<Catalog>): Catalog` returns a valid catalog with all 5 islands in map order (`language`, `math`, `science`, `logic`, `stories`): `language` live with level `lang-l1` (title `{ en: 'Letters', vi: 'Chữ cái' }`) holding lessons `lang-letters-01` v1 (title `{ en: 'Letters A to E', vi: 'Chữ A đến E' }`) and `lang-letters-02` v1 (`{ en: 'Letters F to J', vi: 'Chữ F đến J' }`); `math` live with level `math-l1` (`{ en: 'Counting', vi: 'Đếm' }`) holding `math-count-01` v1 (`{ en: 'Count to 5', vi: 'Đếm đến 5' }`); the other three `coming_soon` with `levels: []`. `buildManifest(overrides?: Partial<PackManifest>): PackManifest` returns `{ schemaVersion: 1, lessonId: 'lang-letters-01', version: 1, files: [lesson.json 1200 bytes, 'cat.webp' image 5000, 'a1-prompt-en-emma.webm' audio en voice-emma-gb 8000, 'a1-prompt-en-jack.webm' audio en voice-jack-us 8000, 'a1-prompt-vi-lan.webm' audio vi voice-lan-vi 8000] }`. Then make `src/testing/build-lesson-pack.ts` re-export them (`export { buildCatalog, buildManifest } from './build-catalog';`) so `@dreamylearn/lesson-schema/testing` exposes everything (no `package.json` change needed unless the export path differs; leave it if not).

## Tests to write (don't run; gate M2-TA runs them)
`src/manifest-catalog.test.ts`:
| Test name | Asserts |
|---|---|
| `accepts a valid manifest` | `validateManifest(buildManifest()).ok` |
| `rejects folder paths and traversal` | file path `'../x.json'` and `'audio/a.webm'` → each not ok, error contains `flat file name` |
| `needs exactly one lesson.json` | no lesson file → error contains `exactly one lesson.json` |
| `rejects duplicate file paths` | the same path twice → `duplicate file path` |
| `audio needs language and voice` | an audio file without `voiceId` → `audio needs lang and voiceId` |
| `accepts a valid catalog` | `validateCatalog(buildCatalog()).ok` |
| `rejects a duplicate island` | two `language` islands → `duplicate island` |
| `a live island needs a level` | `language` live with `levels: []` → `live island needs a level` |
| `rejects a lesson listed twice` | `math-count-01` also under `language` → `duplicate lesson` |
| `coming-soon islands may be empty` | the fixture's science island has no levels and the catalog is valid |
| `accepts a voice` | `voiceSchema.safeParse({ id: 'voice-lan-vi', name: 'Ms. Lan', language: 'vi', accent: 'vi-VN', kind: 'human' }).success` |

## Static checks (all must pass)
- `pnpm --filter @dreamylearn/lesson-schema typecheck` → exit 0
- `pnpm --filter @dreamylearn/content typecheck` → exit 0 (`validateLessonPack` still works for the content package)
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Catalog queries and file selection (M2-25), loading files (M2-03), seed content (M2-15).

## Report (filled in by the sub-agent)
- **Summary:** Added Zod schemas for the pack manifest (`packManifestSchema`, flat file paths, exactly one `lesson.json`, unique paths, audio needs `lang` and `voiceId`), the catalog (`catalogSchema` with duplicate island, live-island-needs-level, duplicate level and duplicate lesson checks), and the voice schema. Added `validateManifest` and `validateCatalog` beside `validateLessonPack` through a shared `validateWith` helper, plus the `buildCatalog` and `buildManifest` fixtures and the test file. Tests were written but not run, per the builder rules.
- **Files changed:** `packages/lesson-schema/src/pack-manifest.ts` (new), `catalog.ts` (new), `voice.ts` (new), `validate.ts`, `index.ts`, `testing/build-catalog.ts` (new), `testing/build-lesson-pack.ts` (re-export), `manifest-catalog.test.ts` (new).
- **Static checks + results:**
  - `pnpm --filter @dreamylearn/lesson-schema typecheck`: exit 0
  - `pnpm --filter @dreamylearn/content typecheck`: exit 0
  - `pnpm lint`: exit 0 (after `eslint --fix` on owned files: import and export sorting)
  - `pnpm format:check`: exit 0 (after `prettier --write` on owned files)
- **Deviations from the card:** None in substance. The `superRefine` body for the catalog was left as an outline in the card, so it was implemented with the four named checks, each issue path pointing at the offending element.
- **Notes for the next agent:** `package.json` was not changed; the `./testing` export still points at `build-lesson-pack.ts`, which now re-exports the catalog and manifest fixtures. `pnpm install --frozen-lockfile` was run in the worktree and did not change the lockfile.
