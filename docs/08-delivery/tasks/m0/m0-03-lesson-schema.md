---
category: delivery
title: "M0-03 Lesson schema v1"
status: todo
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
id: M0-03
milestone: M0
wave: 2
depends_on: [M0-01]
model: sonnet
owns: [packages/lesson-schema/]
---

# M0-03 Lesson schema v1

## Goal
`@dreamylearn/lesson-schema`: the single source of truth for the lesson pack format. It provides TS types, a runtime validator and an exported JSON Schema file (for the .NET API and the CMS later).

## Context (read only these)
- `docs/03-content/lesson-pack-format.md` (whole doc: example + 5 activity templates)
- `docs/03-content/bilingual-model.md`
- `docs/07-engineering/testing-and-refactoring.md` §2

## Steps
1. Package `packages/lesson-schema` (`"name": "@dreamylearn/lesson-schema"`, ESM, `"type": "module"`), extends `../../tsconfig.base.json`. Scripts: `build`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`).
2. Define the schema with **Zod 4** (`zod`), split by concept:
   - `src/localized-text.ts`: `{ en: string; vi?: string }` (EN required, because it is the default)
   - `src/audio.ts`: audio slot = per language, a map of `voiceId → file`
   - `src/curriculum.ts`: tags (`cambridge-yle` | `vn-gdpt-2018`)
   - `src/activities/listen-and-pick.ts` (full, as in the doc). Other 4 types: **only** `tap-choice` in v1; the rest are added in M2-01. Use a discriminated union on `type`.
   - `src/lesson-pack.ts`: the top-level `lessonPackSchema` (`schemaVersion: 1`) + `type LessonPack = z.infer<...>`
   - `src/index.ts`: public exports, including `validateLessonPack(data): { ok: true, value } | { ok: false, errors: string[] }` with readable error paths.
3. Rules: every activity has ≥ 2 choices and **exactly one** `correct: true`; ids unique within a lesson; `estimatedMinutes` 1–15.
4. `scripts/emit-json-schema.ts` → writes `dist/lesson-pack.schema.json` via `z.toJSONSchema`; run it as part of `build`.
5. Test fixtures in `src/testing/`: `buildLessonPack()` builder + `valid-lesson.json` (the doc example).
6. Tests: valid pack passes; missing EN text, zero correct choices, two correct choices, duplicate ids and unknown activity type each fail with a clear error path.

## Acceptance criteria
- [ ] `pnpm --filter @dreamylearn/lesson-schema test` passes (≥ 6 tests)
- [ ] `pnpm --filter @dreamylearn/lesson-schema typecheck` and `build` pass; `dist/lesson-pack.schema.json` exists
- [ ] `pnpm lint` and `pnpm format:check` exit 0

## Out of scope
- drag-match, count-objects, sequence (M2-01). Any UI.

## Report (filled in by the worker)
- **Summary:**
- **Files changed:**
- **Checks run + results:**
- **Deviations from the card:**
- **Follow-ups / notes for the next agent:**
