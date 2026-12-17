---
category: delivery
title: "M2-TC Feature C tests: lesson player, templates, rewards, break reminder"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M2-TC
milestone: M2
feature: M2-FC
type: test
wave: 5
depends_on: [M2-08, M2-09, M2-10, M2-11, M2-12, M2-13, M2-14, M2-20, M2-24, M2-28]
model: haiku
owns: []
---

# M2-TC Feature C tests: lesson player, templates, rewards, break reminder

## Preconditions
Repo root, branch `milestone/m2`, every card in `depends_on` merged.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm --filter @dreamylearn/ui test` | all pass, **≥ 30 tests** |
| 3 | `pnpm --filter kids exec vitest run src/features/lesson-player src/features/activities src/features/eye-health` | all pass, **≥ 75 tests** |
| 4 | `pnpm --filter kids test` | all pass (the whole app suite); write the total in Notes |
| 5 | `pnpm --filter kids typecheck` | exit 0 |
| 6 | `pnpm --filter kids build` | exit 0; `dist/assets` has exactly one `entry-*.js` |
| 7 | `pnpm --filter kids size` | passes; write the size in Notes |
| 8 | `git grep -nE "#[0-9a-fA-F]{3,6}" -- apps/kids/src/features packages/ui/src/components` | no output (palette tokens only) |
| 9 | `git status --porcelain` | no output |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|
| 1 | PASS | `pnpm install --frozen-lockfile` completed (exit 0); build-script warnings only (pnpm approve-builds prompt) |
| 2 | PASS | 7 files, 30 tests passed (threshold >= 30 met) |
| 3 | FAIL | 2 of 17 files failed; 84 passed, 3 failed of 87 tests (threshold >= 75 tests met, but not all pass). Pnpm also printed `Command "vitest" not found` after the run although vitest executed |
| 4 | FAIL | Whole kids suite: 27 of 30 files passed; 138 passed, 6 failed of 144 tests. Failing: LessonPlayerScreen (hint), ChoiceGrid x2, IslandScreen x3 (in addition to the row 3 failures) |
| 5 | PASS | `tsc --noEmit` exit 0 |
| 6 | PASS | Build exit 0; `dist/assets` has exactly one `entry-*.js` (`entry-D9vn3B8Q.js`); PWA precache 26 entries |
| 7 | PASS | size-limit: 121.53 kB gzipped (limit 150 kB) |
| 8 | PASS | `git grep` for hex colours in `apps/kids/src/features` and `packages/ui/src/components`: no matches |
| 9 | PASS | `git status --porcelain` empty |

**Failure details:**

Row 3 (`src/features/lesson-player`, `src/features/activities`, `src/features/eye-health`):
- FAIL `lesson-player/LessonPlayerScreen.test.tsx > hint after the second wrong try`: `TestingLibraryElementError: Unable to find an element with the text: Hint: Count slowly.`
- FAIL `activities/shared/ChoiceGrid.test.tsx > shows the check result on the selected tile`: `Unable to find an accessible element with the role "button" and name "B"` (only button "A" rendered, `disabled=""`).
- FAIL `activities/shared/ChoiceGrid.test.tsx > marks a retry kindly`: `Unable to find an accessible element with the role "button" and name "A"` (accessible name is "ATry again").

Row 4 (full kids suite), in addition to the three row 3 failures above and the same ChoiceGrid failures:
- FAIL `island/IslandScreen.test.tsx > lists the island levels`: `Unable to find an accessible element with the role "list"`; rendered body is an empty `<div />`.
- FAIL `island/IslandScreen.test.tsx > plays the first unfinished level`: same empty-render symptom.
- FAIL `island/IslandScreen.test.tsx > unknown islands are not a dead end`: same empty-render symptom.

Full logs: `C:\Users\Truon\AppData\Local\Temp\claude\s\442704568338\scratchpad\row3.txt` and `row4.txt`. No secrets seen in the output.


Test runners **never change code or config**: only run, observe, report.
