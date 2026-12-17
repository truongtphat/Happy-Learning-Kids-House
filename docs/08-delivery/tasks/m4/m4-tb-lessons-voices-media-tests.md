---
category: delivery
title: "M4-TB Feature B tests: lessons, voices and media API"
status: done
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M4-TB
milestone: M4
feature: M4-FB
type: test
wave: 3
depends_on: [M4-02, M4-04, M4-05]
model: haiku
owns: []
---

# M4-TB Feature B tests: lessons, voices and media API

## Preconditions
Repo root, branch `milestone/m4`, every card in `depends_on` merged, Docker running (integration tests use PostgreSQL containers).

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `dotnet build api/DreamyLearn.slnx` | `0 Warning(s)` and `0 Error(s)` |
| 3 | `dotnet test api/DreamyLearn.slnx` | all pass (104 existing + the new lesson, voice and media tests) |
| 4 | `dotnet format api/DreamyLearn.slnx --verify-no-changes` | exit 0 |
| 5 | `pnpm lint` and `pnpm format:check` | both exit 0 |
| 6 | `pnpm --filter @dreamylearn/api-client test` | all pass |
| 7 | `python .claude/skills/security-review/scripts/security_scan.py` | prints `OK` |
| 8 | `git status --porcelain` | empty |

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

Test runners **never change code or config**: only run, observe, report.
