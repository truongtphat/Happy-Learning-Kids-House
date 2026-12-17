---
category: delivery
title: "M5-15 E2E: play every lesson to the end"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-15
milestone: M5
feature: M5-FD
type: build
wave: 4
depends_on: [M5-TB]
model: haiku
owns: [apps/kids/e2e/all-lessons.spec.ts]
---

# M5-15 E2E: play every lesson to the end

## Goal
One Playwright spec that opens every catalog lesson and completes it with the solver, so a broken lesson (missing picture, duplicate accessible name, unsolvable activity) fails loudly before publishing.

## Context
- `apps/kids/e2e/solve.ts` exports `readSeedLesson(id)` and `solveActivity(page, activity, language)`. `journey.spec.ts` shows the flow and button names. The lesson route is `/lesson/:lessonId`.
- The catalog is `content/catalog.json`; lesson ids come from its islands → levels → lessons.

## Files
| File | Purpose |
|---|---|
| `apps/kids/e2e/all-lessons.spec.ts` | Reads the catalog file with `readFileSync` (path as in `solve.ts`), flattens all lesson ids of live islands. Generates one `test` per lesson and per language (`en`, `vi`): go to `/`, set the language (use the same control `journey.spec.ts` or the welcome screen offers; if the app has no switch, set `localStorage` key used by i18next before loading), open `/lesson/<id>`, run `solveActivity` for every activity, expect the heading `You did it!` (EN) or its VI text, and expect no `console` error messages (collect with `page.on('console')`, fail on `type() === 'error'`). Only the `desktop` project runs it (`test.skip(testInfo.project.name !== 'desktop')`). |

## Steps
1. Read `journey.spec.ts` and `solve.ts`; reuse them, do not copy their logic.
2. Find the Vietnamese completion heading in `apps/kids/src/locales/vi.json` (key used by the completion screen) and use that exact text.
3. Write the spec. Do not run the e2e (gate M5-06 runs it).

## Tests to write
The spec is the test.

## Static checks (run these, all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
- Changing the solver or any lesson; offline checks (already in `journey.spec.ts`).

## Report (filled in by the sub-agent)
- **Summary:** Added `apps/kids/e2e/all-lessons.spec.ts`. It reads `content/catalog.json`, takes every lesson of `live` islands, and generates one test per lesson per language (`en`, `vi`). Each test sets `dreamylearn.language` via `addInitScript`, opens `/lesson/<id>`, solves every activity with `solveActivity` (reused from `solve.ts`), expects the completion heading (`You did it!` / `Con làm được rồi!`), and asserts no console errors. Runs only on the `desktop` project. Tests not run, per card.
- **Files changed:** `apps/kids/e2e/all-lessons.spec.ts` (new), this card's Report section.
- **Static checks + results:**
  - `pnpm --filter kids typecheck` → exit 0
  - `pnpm lint` → exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not touched)
  - `pnpm format:check` → exit 0
- **Deviations from the card:** Language is set through the `dreamylearn.language` localStorage key (the app has no switch on `/`), as the card allows. Ran `pnpm install --frozen-lockfile` in the worktree to get the static checks to run (no lockfile change).
- **Notes for the next agent:** Gate M5-06 must confirm that lessons open directly at `/lesson/<id>` without the island/map flow. The completion heading is found by role heading; if VI copy changes in `vi.json`, update `COMPLETION_HEADINGS`.
