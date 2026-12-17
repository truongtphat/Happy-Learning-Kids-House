---
category: delivery
title: "M2-TD Feature D tests: world map and island screens"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M2-TD
milestone: M2
feature: M2-FD
type: test
wave: 6
depends_on: [M2-06, M2-07]
model: haiku
owns: []
---

# M2-TD Feature D tests: world map and island screens

## Preconditions
Repo root, branch `milestone/m2`, every card in `depends_on` merged.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm --filter kids exec vitest run src/features/world-map src/features/island` | all pass, **≥ 12 tests** |
| 3 | `pnpm --filter kids test` | all pass; write the total in Notes |
| 4 | `pnpm --filter kids typecheck` | exit 0 |
| 5 | `pnpm --filter kids build` | exit 0; `dist/assets` has a separate `db-*.js` chunk (Dexie) |
| 6 | `pnpm --filter kids size` | passes; write the size in Notes |
| 7 | `git grep -n "fixtures/islands" -- apps/kids/src` | no output |
| 8 | `git status --porcelain` | no output |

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

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output (redact any secret-looking value).

Test runners **never change code or config**: only run, observe, report.
