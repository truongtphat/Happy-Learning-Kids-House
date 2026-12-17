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
| 1 | PASS | `pnpm install --frozen-lockfile` exit 0; build-script warnings only (esbuild, lefthook not approved; pnpm approve-builds prompt) |
| 2 | PASS | 7 files, 30 tests passed (threshold >= 30 met) |
| 3 | PASS | 17 files, 87 tests passed (threshold >= 75 met) |
| 4 | PASS | Whole kids suite: 31 files, 152 tests passed, 0 failed |
| 5 | PASS | `pnpm --filter kids typecheck` exit 0 |
| 6 | PASS | Build exit 0; `dist/assets` has exactly one `entry-*.js` (`entry-BBG-O2kO.js`); PWA precache 28 entries |
| 7 | PASS | size-limit: 121.58 kB gzipped (limit 150 kB) |
| 8 | PASS | `git grep` for hex colours in `apps/kids/src/features` and `packages/ui/src/components`: no matches |
| 9 | PASS | `git status --porcelain` empty before commit of this report |

**Failure details:** none (all rows PASS on this rerun).

Test runners **never change code or config**: only run, observe, report.
