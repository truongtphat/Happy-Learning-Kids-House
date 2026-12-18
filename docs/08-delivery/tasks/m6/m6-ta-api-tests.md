---
category: delivery
title: "M6-TA Feature A tests: play days, rewards, summary, export and delete"
status: in-progress
updated: 2026-12-18
related:
  - 08-delivery/execution-model.md
id: M6-TA
milestone: M6
feature: M6-FA
type: test
wave: 3
depends_on: [M6-09, M6-10, M6-11, M6-12]
model: haiku
owns: []
---

# M6-TA Feature A tests: play days, rewards, summary, export and delete

## Preconditions
Repo root, branch `milestone/m6`, every card in `depends_on` merged. **Docker must be running** (row 4). If `docker info` fails, report row 4 as `BLOCKED: docker not running` and continue with the other rows.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `dotnet build api/DreamyLearn.slnx -c Release` | `0 Warning(s)` and `0 Error(s)` |
| 3 | `dotnet test api/DreamyLearn.slnx -c Release --no-build --filter "Category!=Integration"` | all pass |
| 4 | `dotnet test api/DreamyLearn.slnx -c Release --no-build --filter "Category=Integration"` | all pass |
| 5 | `dotnet format api/DreamyLearn.slnx --verify-no-changes` | exit 0 |
| 6 | `pnpm api:generate` then `git status --porcelain packages/api-client` | exit 0; the client changes (new `playDay`, summary, export and delete); report the changed files |
| 7 | `pnpm --filter @dreamylearn/api-client test` | all pass |
| 8 | `pnpm lint` and `pnpm format:check` | both exit 0 |
| 9 | `python .claude/skills/security-review/scripts/security_scan.py` | prints `OK` |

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

**Failure details:** for each FAIL paste the first ~30 relevant lines.

Test runners **never change code or config**: only run, observe, report. Step 6 regenerates a generated client by design; report it, the orchestrator commits it.
