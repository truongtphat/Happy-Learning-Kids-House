---
category: delivery
title: "M1-TB Feature B tests: layout components and prototype screens"
status: in-progress
updated: 2026-12-16
related:
  - 08-delivery/execution-model.md
id: M1-TB
milestone: M1
feature: M1-FB
type: test
wave: 3
depends_on: [M1-09, M1-06]
model: haiku
owns: []
---

# M1-TB Feature B tests: layout components and prototype screens

## Preconditions
Repo root, branch `milestone/m1`, `pnpm install` done.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm --filter @dreamylearn/ui test` | all pass, **≥ 29 tests** (6 Button + 9 contrast + 14 layout) |
| 2 | `pnpm --filter kids test` | all pass, **≥ 15 tests** |
| 3 | `pnpm --filter kids typecheck` | exit 0 |
| 4 | `pnpm --filter kids build` | exit 0 |
| 5 | `pnpm --filter kids size` | every entry under its limit (150 KB) |
| 6 | `pnpm lint` | exit 0 |
| 7 | `grep -rEn "#[0-9a-fA-F]{3,6}" apps/kids/src packages/ui/src --include=*.tsx` | no output |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output (redact any secret-looking value).

Test runners **never change code or config**: only run, observe, report.
