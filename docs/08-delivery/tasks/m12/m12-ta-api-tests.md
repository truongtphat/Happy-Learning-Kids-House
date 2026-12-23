---
category: delivery
title: "M12-TA Gate: play time and paths API"
status: todo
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
