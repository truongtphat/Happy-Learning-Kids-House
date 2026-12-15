---
category: delivery
title: "M0-03 Lesson schema v1"
status: in-progress
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
id: M0-03
milestone: M0
feature: M0-FB
type: build
wave: 2
depends_on: [M0-01]
model: haiku
owns: [packages/lesson-schema/]
---

# M0-03 Lesson schema v1

## Goal
Package `@dreamylearn/lesson-schema`: Zod 4 schemas, TS types, `validateLessonPack()` and an exported JSON Schema file. It is the single source of truth for lesson packs.

## Files
| File | Purpose |
|---|---|
| `packages/lesson-schema/package.json` | Package config |
| `packages/lesson-schema/tsconfig.json` | Extends the base config |
| `packages/lesson-schema/vitest.config.ts` | Test config (node environment) |
| `src/localized-text.ts` | `{ en, vi? }` text |
| `src/audio.ts` | Audio slot: language → voiceId → file |
| `src/curriculum.ts` | Curriculum tags |
| `src/activities/choice.ts` | Shared choice schema |
| `src/activities/listen-and-pick.ts` | Activity type 1 |
| `src/activities/tap-choice.ts` | Activity type 2 |
| `src/lesson-pack.ts` | Top-level schema + rules |
| `src/validate.ts` | `validateLessonPack()` |
| `src/index.ts` | Public exports |
| `src/testing/build-lesson-pack.ts` | Test data builder |
| `scripts/emit-json-schema.ts` | Writes `dist/lesson-pack.schema.json` |
| `src/lesson-pack.test.ts` | Tests (written, not run) |

All `src/` paths are inside `packages/lesson-schema/`.

## Steps
1. **`package.json`**
```json
{
  "name": "@dreamylearn/lesson-schema",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "exports": { ".": "./src/index.ts", "./lesson-pack.schema.json": "./dist/lesson-pack.schema.json" },
  "scripts": {
    "build": "tsx scripts/emit-json-schema.ts",
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  }
}
```
Then: `pnpm --filter @dreamylearn/lesson-schema add zod` and `pnpm --filter @dreamylearn/lesson-schema add -D vitest tsx typescript @types/node`.

2. **`tsconfig.json`**: `{ "extends": "../../tsconfig.base.json", "compilerOptions": { "types": ["node"] }, "include": ["src", "scripts", "vitest.config.ts"] }`
   **`vitest.config.ts`**: `import { defineConfig } from 'vitest/config'; export default defineConfig({ test: { environment: 'node' } });`

3. **Schemas** (Zod 4: `import { z } from 'zod';`):
```ts
// localized-text.ts: English is the default language, so it is required
export const localizedTextSchema = z.object({ en: z.string().min(1), vi: z.string().min(1).optional() });

// audio.ts: { en: { "voice-emma-gb": "file.webm" }, vi: {...} }
const voiceFilesSchema = z.record(z.string().min(1), z.string().min(1));
export const audioSlotSchema = z.object({ en: voiceFilesSchema.optional(), vi: voiceFilesSchema.optional() });

// curriculum.ts
export const curriculumTagSchema = z.object({
  framework: z.enum(['cambridge-yle', 'vn-gdpt-2018']),
  level: z.string().optional(), subject: z.string().optional(),
  grade: z.number().int().min(1).max(5).optional(), code: z.string().min(1),
});

// activities/choice.ts
export const choiceSchema = z.object({
  id: z.string().min(1), label: z.string().optional(), image: z.string().optional(),
  correct: z.boolean().optional(),
});

// activities/listen-and-pick.ts
export const listenAndPickSchema = z.object({
  id: z.string().min(1), type: z.literal('listen-and-pick'),
  prompt: localizedTextSchema, promptAudio: audioSlotSchema.optional(),
  targetAudio: audioSlotSchema,
  choices: z.array(choiceSchema).min(2).max(4),
  feedback: z.object({ correct: localizedTextSchema, retry: localizedTextSchema }),
});
// activities/tap-choice.ts: same as listen-and-pick but type 'tap-choice' and no targetAudio

// lesson-pack.ts
export const activitySchema = z.discriminatedUnion('type', [listenAndPickSchema, tapChoiceSchema]);
export const lessonPackSchema = z.object({
  schemaVersion: z.literal(1), lessonId: z.string().min(1),
  island: z.enum(['language', 'math', 'science', 'logic', 'stories']),
  level: z.number().int().min(1), objective: localizedTextSchema,
  estimatedMinutes: z.number().int().min(1).max(15),
  curriculum: z.array(curriculumTagSchema),
  activities: z.array(activitySchema).min(1),
  rewards: z.object({ stars: z.number().int().min(1).max(3), xp: z.number().int().min(0) }),
}).superRefine((pack, ctx) => {
  // Rule 1: each activity has exactly one correct choice.
  // Rule 2: activity ids are unique; choice ids are unique within their activity.
  // Report with ctx.addIssue({ code: 'custom', path: ['activities', i, 'choices'], message: 'must have exactly one correct choice' })
  // and path ['activities', i, 'id'] with message 'duplicate activity id'.
});
export type LessonPack = z.infer<typeof lessonPackSchema>;
```

4. **`validate.ts`**
```ts
export type ValidationResult = { ok: true; value: LessonPack } | { ok: false; errors: string[] };
export function validateLessonPack(data: unknown): ValidationResult {
  const result = lessonPackSchema.safeParse(data);
  if (result.success) return { ok: true, value: result.data };
  return { ok: false, errors: result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`) };
}
```
   **`index.ts`** exports: `lessonPackSchema`, `activitySchema`, `localizedTextSchema`, `audioSlotSchema`, `curriculumTagSchema`, `validateLessonPack`, and types `LessonPack`, `ValidationResult`.

5. **`src/testing/build-lesson-pack.ts`**: `export function buildLessonPack(overrides: Partial<LessonPack> = {}): LessonPack` returns a valid pack (id `lang-alpha-01`, island `language`, 1 `listen-and-pick` activity with 3 choices where `c2` is correct, EN+VI text, one cambridge-yle tag), merged with `overrides`.

6. **`scripts/emit-json-schema.ts`**: `mkdirSync('dist', { recursive: true })`, then `writeFileSync('dist/lesson-pack.schema.json', JSON.stringify(z.toJSONSchema(lessonPackSchema, { unrepresentable: 'any' }), null, 2))`, then `console.log('OK: wrote dist/lesson-pack.schema.json')`.

7. `dist/` is already git-ignored at the root; nothing else to ignore.

## Tests to write (don't run; gate M0-TB runs them)
File `packages/lesson-schema/src/lesson-pack.test.ts` (`describe('validateLessonPack')`):
| Test name | Given → then |
|---|---|
| `accepts a valid lesson pack` | `buildLessonPack()` → `ok === true` |
| `rejects missing English text` | objective `{ vi: 'x' }` → `ok === false`, an error contains `objective.en` |
| `rejects an activity with no correct choice` | all choices `correct: false` → error contains `exactly one correct choice` |
| `rejects an activity with two correct choices` | two choices `correct: true` → error contains `exactly one correct choice` |
| `rejects duplicate activity ids` | two activities with id `a1` → error contains `duplicate activity id` |
| `rejects an unknown activity type` | activity `type: 'dance'` → `ok === false` |
| `accepts Vietnamese as optional` | objective `{ en: 'Hi' }` → `ok === true` |

## Static checks (all must pass)
- `pnpm install` → exit 0
- `pnpm --filter @dreamylearn/lesson-schema typecheck` → exit 0
- `pnpm --filter @dreamylearn/lesson-schema build` → prints `OK: wrote dist/lesson-pack.schema.json`
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
drag-match, count-objects, sequence (M2-01). Any UI.

## Report (filled in by the sub-agent)
- **Summary:** Built `@dreamylearn/lesson-schema`: Zod 4 lesson-pack schemas (localized text, audio slots, curriculum tags, choice, listen-and-pick, tap-choice), cross-field rules in `superRefine`, `validateLessonPack()`, test builder, and a JSON Schema emitter. Tests written, not run.
- **Files changed:** `packages/lesson-schema/` (package.json, tsconfig.json, vitest.config.ts, scripts/emit-json-schema.ts, src/**), `pnpm-lock.yaml`, this card's Report section.
- **Static checks + results:**
  - `pnpm install`: exit 0
  - `pnpm --filter @dreamylearn/lesson-schema typecheck`: exit 0
  - `pnpm --filter @dreamylearn/lesson-schema build`: prints `OK: wrote dist/lesson-pack.schema.json`
  - `pnpm lint`: exit 0 (1 warning: `no-console` in scripts/emit-json-schema.ts, from the card's `console.log`)
  - `pnpm format:check`: exit 0
- **Deviations from the card:** none in behavior. Duplicate choice ids are also rejected (`duplicate choice id`), which the card's rules did not spell out. Test file details (fixtures and casts) were written to the card's test names and expectations.
- **Notes for the next agent:** `esbuild` build script was ignored by pnpm (warning only); `tsx` still ran the build. The `no-console` warning could be removed by a logger or `process.stdout.write` if the team wants zero warnings.
