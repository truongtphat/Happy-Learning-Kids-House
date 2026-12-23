---
category: delivery
title: "M12-TA Gate: play time and paths API"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m12-plan.md
  - 08-delivery/roadmap-tasks.md
id: M12-TA
milestone: M12
feature: M12-FA
type: test
wave: 4
depends_on: [M12-01, M12-02]
model: main
owns: []
---

# M12-TA Gate: play time and paths API

## Goal
The contract is proven before the app is built on it.

## Preconditions
Docker is running; no local API is running.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `dotnet test api/DreamyLearn.slnx` | all pass |
| 2 | Apply both migrations to a database with old play days | rows and totals are kept |
| 3 | `pnpm api:generate`, then `git status --short packages/api-client` | no change |
| 4 | `pnpm --filter @dreamylearn/api-client test` | all pass |

## Report

Run 2026-12-23: **ALL PASS**.

| # | Result |
|---|---|
| 1 | 428 pass: 138 integration, 290 unit. Run with `-c Release`, because a local API that was already running locks the Debug build |
| 2 | A database at `AddLevelContentLanguage` with 10 play days (1045 seconds): after both migrations 10 rows, 1045 seconds, all with the empty source id. A second source for an old day adds up |
| 3 | No change after generating again (built with `-c Release` for the same reason) |
| 4 | 4 pass |
