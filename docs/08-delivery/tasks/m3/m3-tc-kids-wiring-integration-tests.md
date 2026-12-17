---
category: delivery
title: "M3-TC Feature C tests: kids wiring and integration"
status: done
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M3-TC
milestone: M3
feature: M3-FC
type: test
wave: 4
depends_on: [M3-07, M3-08, M3-09]
model: haiku
owns: []
---

# M3-TC Feature C tests: kids wiring and integration

## Preconditions
Repo root, branch `milestone/m3`, every card in `depends_on` merged. **Docker must be running** (row 4). If `docker info` fails, report row 4 as `BLOCKED: docker not running` and continue with the other rows.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `dotnet build api/DreamyLearn.slnx` | `0 Warning(s)` and `0 Error(s)` |
| 3 | `dotnet test api/DreamyLearn.slnx --filter "Category!=Integration"` | all pass (at least 58) |
| 4 | `dotnet test api/DreamyLearn.slnx --filter "Category=Integration"` | all pass (18) |
| 5 | `dotnet format api/DreamyLearn.slnx --verify-no-changes` | exit 0 |
| 6 | `pnpm --filter kids test` and `pnpm --filter @dreamylearn/api-client test` | all pass (kids: previous 152 + the new tests) |
| 7 | `pnpm --filter kids typecheck` and `pnpm --filter kids build` | exit 0 |
| 8 | `pnpm --filter kids size` | exit 0; report the initial JS size (limit 150 KB) |
| 9 | `python .claude/skills/i18n-check/scripts/i18n_check.py` | prints `OK` (no missing or unused keys) |
| 10 | `pnpm lint` and `pnpm format:check` | both exit 0 |
| 11 | `pnpm --filter kids e2e` | all pass (previous 15) |
| 12 | `python .claude/skills/security-review/scripts/security_scan.py` | prints `OK` |
| 13 | `git status --porcelain` | empty |

## Report (fill in exactly this table, then the failure details with exact error text and test names)
| # | Result (PASS/FAIL/BLOCKED) | Notes |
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
| 10 | | |
| 11 | | |
| 12 | | |
| 13 | | |

Test runners **never change code or config**: only run, observe, report.
