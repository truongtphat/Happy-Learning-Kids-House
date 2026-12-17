---
category: delivery
title: "M1-TB Feature B tests: layout components and prototype screens"
status: done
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
| 1 | PASS | 29 tests passed in 7 files (≥ 29 required) |
| 2 | PASS | 15 tests passed in 5 files (≥ 15 required) |
| 3 | PASS | `tsc --noEmit` exit 0 |
| 4 | PASS | Vite build exit 0; PWA precache 7 entries |
| 5 | PASS | 119.98 kB gzipped (limit 150 kB) |
| 6 | PASS | `eslint .` exit 0 |
| 7 | PASS | No hard-coded hex colors in `apps/kids/src` or `packages/ui/src` (grep exit 1, no matches) |

**Failure details:** none (no FAIL rows).

Test runners **never change code or config**: only run, observe, report.
