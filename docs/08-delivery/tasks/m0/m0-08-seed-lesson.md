---
category: delivery
title: "M0-08 Seed lesson"
status: todo
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
id: M0-08
milestone: M0
wave: 3
depends_on: [M0-03]
model: haiku
owns: [content/]
---

# M0-08 Seed lesson

## Goal
One valid sample lesson pack in `content/seed`, plus a command that validates every seed lesson. This proves the schema works on real files and gives M2 something to load.

## Context (read only these)
- `docs/03-content/lesson-pack-format.md` (example lesson)
- `packages/lesson-schema/src/index.ts` (from M0-03): `validateLessonPack`

## Steps
1. `content/seed/lang-alpha-01/lesson.json`: based on the doc example, with 3 activities (`listen-and-pick` ×2, `tap-choice` ×1), EN + VI text, curriculum tags. Audio/image file names may point to files that don't exist yet.
2. `content/package.json` (`"name": "content"`, private) with dependency `@dreamylearn/lesson-schema` (`workspace:*`) and script `validate` → `scripts/validate-seed.ts`, run with `tsx`.
3. `scripts/validate-seed.ts`: finds every `content/seed/*/lesson.json`, validates it, prints only failures, and exits 1 on any failure. Prints `OK: N lessons valid` on success.

## Acceptance criteria
- [ ] `pnpm --filter content validate` prints `OK: 1 lessons valid`
- [ ] Breaking the JSON (e.g. removing the correct choice) makes it exit 1 with a clear message (check, then revert)
- [ ] `pnpm format:check` exits 0

## Out of scope
- Real media files, more lessons (M2-15).

## Report (filled in by the worker)
- **Summary:**
- **Files changed:**
- **Checks run + results:**
- **Deviations from the card:**
- **Follow-ups / notes for the next agent:**
