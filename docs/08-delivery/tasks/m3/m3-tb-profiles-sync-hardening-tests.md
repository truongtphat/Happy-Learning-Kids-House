---
category: delivery
title: "M3-TB Feature B tests: profiles, sync and hardening"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M3-TB
milestone: M3
feature: M3-FB
type: test
wave: 3
depends_on: [M3-03, M3-05, M3-14]
model: haiku
owns: []
---

# M3-TB Feature B tests: profiles, sync and hardening

## Preconditions
Repo root, branch `milestone/m3`, every card in `depends_on` merged. No database or Docker is needed (the tests are unit tests and `/health` + invalid-body requests).

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `dotnet build api/DreamyLearn.slnx` | `0 Warning(s)` and `0 Error(s)` |
| 3 | `dotnet test api/DreamyLearn.slnx` | all pass, at least 55 tests (26 from feature A + children 10 + sync 11 + hardening 8) |
| 4 | `dotnet format api/DreamyLearn.slnx --verify-no-changes` | exit 0 |
| 5 | `dotnet ef migrations script --idempotent --project api/src/DreamyLearn.Api` | exit 0; output contains `updated_at` for `lesson_progress` |
| 6 | `pnpm lint` and `pnpm format:check` | both exit 0 |
| 7 | `python .claude/skills/security-review/scripts/security_scan.py` | prints `OK` |
| 8 | `git grep -n -E "(Password|Pwd)=[^;\"$]+" -- api ":!api/tests"` | no output |
| 9 | `git grep -n -E "AllowAnyOrigin|WithOrigins\(\"\*\"" -- api` | no output (no wildcard CORS) |
| 10 | `git status --porcelain` | empty |

## Report (fill in exactly this table, then the failure details with the exact error text)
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
| 10 | | |

Test runners **never change code or config**: only run, observe, report.
