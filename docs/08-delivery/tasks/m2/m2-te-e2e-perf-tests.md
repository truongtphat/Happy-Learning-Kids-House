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
| 1 |  |  |
| 2 |  |  |
| 3 |  |  |
| 4 |  |  |
| 5 |  |  |
| 6 |  |  |
| 7 |  |  |
| 8 |  |  |
| 9 |  |  |
| 10 |  |  |
| 11 |  |  |

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output (redact any secret-looking value).

Test runners **never change code or config**: only run, observe, report.
