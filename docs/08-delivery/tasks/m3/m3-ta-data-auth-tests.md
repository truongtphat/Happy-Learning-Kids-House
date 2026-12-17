---
category: delivery
title: "M3-TA Feature A tests: data model, catalog and auth"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M3-TA
milestone: M3
feature: M3-FA
type: test
wave: 3
depends_on: [M3-01, M3-02, M3-04]
model: haiku
owns: []
---

# M3-TA Feature A tests: data model, catalog and auth

## Preconditions
Repo root, branch `milestone/m3`, every card in `depends_on` merged. No database or Docker is needed (the tests inspect the EF model and pure functions).

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `dotnet build api/DreamyLearn.slnx` | `0 Warning(s)` and `0 Error(s)` |
| 3 | `dotnet test api/DreamyLearn.slnx` | all pass, at least 25 tests (health 1 + model 7 + catalog 7 + auth 10) |
| 4 | `dotnet format api/DreamyLearn.slnx --verify-no-changes` | exit 0 |
| 5 | `dotnet ef migrations script --idempotent --project api/src/DreamyLearn.Api` | exit 0; output contains `CREATE TABLE` for all 16 tables (the 15 in the data model + `refresh_token`) |
| 6 | `pnpm lint` and `pnpm format:check` | both exit 0 |
| 7 | `python .claude/skills/security-review/scripts/security_scan.py` | prints `OK` |
| 8 | `git grep -n -E "(Password|Pwd)=[^;\"$]+" -- api ":!api/tests"` | no output (no connection-string password in API code) |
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
