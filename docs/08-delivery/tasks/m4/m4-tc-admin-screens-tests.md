---
category: delivery
title: "M4-TC Feature C tests: admin shell and screens"
status: todo
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M4-TC
milestone: M4
feature: M4-FC
type: test
wave: 6
depends_on: [M4-12, M4-13, M4-14]
model: haiku
owns: []
---

# M4-TC Feature C tests: admin shell and screens

## Preconditions
Repo root, branch `milestone/m4`, every card in `depends_on` merged.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm --filter admin typecheck` | exit 0 |
| 3 | `pnpm --filter admin test` | all pass |
| 4 | `pnpm --filter admin build` | exit 0 |
| 5 | `pnpm lint` and `pnpm format:check` | both exit 0 |
| 6 | `pnpm test` | all pass (kids and packages unchanged) |
| 7 | `python .claude/skills/security-review/scripts/security_scan.py` | prints `OK` |
| 8 | `git grep -n -E "localStorage\.(set|get)Item\([^)]*(token|Token)" -- apps/admin/src` | no output (no token in storage) |
| 9 | `git status --porcelain` | empty |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|
| 1 | | |
| 2 | | |
| 3 | | |
| 4 | | |
| 5 | | |
| 6 | | |
| 7 | | |
| 8 | | |
| 9 | | |

Test runners **never change code or config**: only run, observe, report.
