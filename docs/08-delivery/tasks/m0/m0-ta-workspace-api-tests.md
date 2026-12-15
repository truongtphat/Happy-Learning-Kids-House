---
category: delivery
title: "M0-TA Feature A tests: workspace and API"
status: done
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
| 1 | PASS | pnpm install --frozen-lockfile exit 0 |
| 2 | PASS | pnpm lint exit 0 |
| 3 | PASS | pnpm format:check exit 0 |
| 4 | PASS | dotnet build: 0 Warning(s), 0 Error(s) |
| 5 | PASS | dotnet test: Passed 1, Failed 0 |
| 6 | PASS | dotnet format --verify-no-changes exit 0 |
| 7 | FAIL | `.env` created; `up -d --build` failed while pulling the base image (`failed to receive status: rpc error ... EOF`). Docker engine pipe `dockerDesktopLinuxEngine` then disappeared; `docker info` now fails. Stack never came up. |
| 8 | FAIL | `curl http://localhost:8080/health` returned nothing (curl exit 7) on all 10 retries (3 s apart). API not running. |
| 9 | PASS | `compose down -v` exit 0 (run while engine unreachable; no output). `.env` deleted separately with `rm` after the `down` step. |
| 10 | PASS | `compose config` on `.env.example` exit 0; `db` has no `ports` entry |
| 11 | PASS | security_scan.py: `OK: 4/4 scanners clean` |

**Failure details:**

Row 7 (docker compose up --build):
```
#6 [build 1/4] FROM mcr.microsoft.com/dotnet/sdk:10.0@sha256:8e275ae1...
#6 sha256:38eb18bf... 77.59MB / 197.40MB 38.7s
failed to receive status: rpc error: code = Unavailable desc = error reading from server: EOF
```
Follow-up (same shell session):
```
failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine; check if the path is correct and if the daemon is running: open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.
```
(`docker info` at the start of the run exited 0; it failed after the build error.)

Row 8 (health check): curl exit 7 (connection refused / no listener) on every attempt. No body returned.

Note on row 9: the card's `down -v && rm .env` was split so `.env` is removed even if `down` fails.

Test runners **never change code or config**: only run, observe, report.

**Orchestrator follow-up (2026-12-15):** #7/#8 failed because the Docker Desktop engine dropped out while pulling the .NET SDK image (environment, not code). Rerun by the orchestrator once the engine was back: #7 stack up (db healthy, api running), #8 `{"status":"ok"}`, #9 down + `.env` removed; the db port is not reachable from the host. Gate passed.
