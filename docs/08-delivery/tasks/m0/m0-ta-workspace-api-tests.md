---
category: delivery
title: "M0-TA Feature A tests: workspace and API"
status: in-progress
updated: 2026-12-15
related:
  - 08-delivery/execution-model.md
id: M0-TA
milestone: M0
feature: M0-FA
type: test
wave: 3
depends_on: [M0-01, M0-02, M0-05]
model: haiku
owns: []
---

# M0-TA Feature A tests: workspace and API

## Preconditions
- Run from the repo root on branch `milestone/m0` (or your worktree of it).
- **Docker Desktop is running** (`docker info` exits 0). If not, mark tests 7–9 as `SKIPPED (docker not running)`.
- Create `.env` from `.env.example` for test 7 and delete it after test 9.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm lint` | exit 0 |
| 3 | `pnpm format:check` | exit 0 |
| 4 | `dotnet build api/DreamyLearn.slnx` | `0 Warning(s)` and `0 Error(s)` |
| 5 | `dotnet test api/DreamyLearn.slnx` | all tests pass (≥ 1) |
| 6 | `dotnet format api/DreamyLearn.slnx --verify-no-changes` | exit 0 |
| 7 | `cp .env.example .env && docker compose -f infra/docker-compose.yml --env-file .env up -d --build` | exit 0; `docker compose -f infra/docker-compose.yml ps` shows `db` healthy and `api` running |
| 8 | `curl -s http://localhost:8080/health` (retry up to 10× with 3 s waits) | output is `{"status":"ok"}` |
| 9 | `docker compose -f infra/docker-compose.yml --env-file .env down -v && rm .env` | exit 0 |
| 10 | `docker compose -f infra/docker-compose.yml --env-file .env.example config` | contains no `ports` entry under `db` |
| 11 | `python .claude/skills/security-review/scripts/security_scan.py` | prints `OK` |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output (redact any secret-looking value).

Test runners **never change code or config**: only run, observe, report.
