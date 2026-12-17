---
category: delivery
title: "M2-TE Feature E tests: E2E journeys, performance, full check"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M2-TE
milestone: M2
feature: M2-FE
type: test
wave: 8
depends_on: [M2-16, M2-17]
model: haiku
owns: []
---

# M2-TE Feature E tests: E2E journeys, performance, full check

## Preconditions
Repo root, branch `milestone/m2`, every card in `depends_on` merged. Microsoft Edge is installed (`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`); in Git Bash prefix the e2e command with `PLAYWRIGHT_CHANNEL=msedge` (PowerShell: `$env:PLAYWRIGHT_CHANNEL='msedge';`). Nothing else listens on port 4173.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `PLAYWRIGHT_CHANNEL=msedge pnpm --filter kids e2e` | **12 journey tests pass** (4 × phone, tablet, desktop) and **3 perf tests pass** on desktop (6 perf skips on the other projects are expected); copy the `timing` annotations (first and repeat visit, ms) into Notes |
| 3 | `pnpm lint` | exit 0 |
| 4 | `pnpm format:check` | exit 0 |
| 5 | `pnpm typecheck` | exit 0 |
| 6 | `pnpm test` | all pass |
| 7 | `pnpm build` | exit 0 |
| 8 | `pnpm --filter kids size` | passes |
| 9 | `pnpm --filter @dreamylearn/content validate` | prints `OK: 6 lessons valid, catalog valid` |
| 10 | `dotnet test api/DreamyLearn.slnx` | all pass |
| 11 | `git status --porcelain` | no output (`playwright-report/` and `test-results/` are ignored) |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|
| 1 | PASS | `pnpm install --frozen-lockfile` exit 0 (12.5 s) |
| 2 | PASS | 15 passed, 6 skipped (12 journey tests: 4 × phone, tablet, desktop; 3 perf on desktop; 6 perf skips expected). Timing: first visit 2285 ms, repeat visit 107 ms (desktop run; the perf spec was re-run once alone with the JSON reporter to read the annotations, which the list reporter does not print) |
| 3 | PASS | exit 0, 0 errors, 1 warning: `react-refresh/only-export-components` in `apps/kids/src/features/activities/shared/ItemPicture.tsx` line 6 |
| 4 | PASS | Prettier: all files formatted |
| 5 | PASS | `tsc --noEmit` clean for kids, admin, content |
| 6 | PASS | kids: 31 files, 152 tests passed |
| 7 | PASS | exit 0, kids build emitted `dist/sw.js` |
| 8 | PASS | 121.58 kB gzipped (limit 150 kB) |
| 9 | PASS | `OK: 6 lessons valid, catalog valid` |
| 10 | PASS | 1 test project, 1 passed, 0 failed |
| 11 | PASS | no output |

**Failure details:** none.

Test runners **never change code or config**: only run, observe, report.
