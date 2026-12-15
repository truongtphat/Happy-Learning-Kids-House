---
category: delivery
title: "M0-TC Feature C tests: kids and admin app shells"
status: in-progress
updated: 2026-12-15
related:
  - 08-delivery/execution-model.md
  - 02-brand/ux-ui-guidelines.md
id: M0-TC
milestone: M0
feature: M0-FC
type: test
wave: 4
depends_on: [M0-06, M0-07]
model: haiku
owns: []
---

# M0-TC Feature C tests: kids and admin app shells

## Preconditions
Repo root, branch `milestone/m0`, `pnpm install` done.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm --filter kids test` | all pass, **≥ 4 tests** |
| 2 | `pnpm --filter kids build` | exit 0; `apps/kids/dist/sw.js` and `apps/kids/dist/manifest.webmanifest` exist |
| 3 | `pnpm --filter kids size` | within the 150 KB limit (report the measured size) |
| 4 | `pnpm --filter admin test` | all pass, **≥ 3 tests** |
| 5 | `pnpm --filter admin build` | exit 0 and **no** `apps/admin/dist/sw.js` |
| 6 | `grep -rEn "#[0-9a-fA-F]{6}\b" apps/kids/src apps/admin/src --include=*.tsx` | no output (no raw colors in components) |
| 7 | `grep -rn "viewport-fit=cover" apps/kids/index.html` | one match |

Visual checks (responsive layout at 375 / 820 / 1366 px, offline reload) are done by the orchestrator with the `ux-review` skill, not by this runner.

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output (redact any secret-looking value).

Test runners **never change code or config**: only run, observe, report.
