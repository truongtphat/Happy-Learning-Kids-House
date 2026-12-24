---
category: delivery
title: "M14-TA Gate: API for record, pictures and crayons"
status: todo
updated: 2026-12-24
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-TA
milestone: M14
feature: M14-FA
type: test
wave: 4
depends_on: [M14-04, M14-05]
model: main
owns: [api/tests/]
---

# M14-TA Gate: API for record, pictures and crayons

## Goal
Prove both API features together before the screens use them.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `dotnet test --solution api/DreamyLearn.slnx` (needs Docker) | all pass |
| 2 | New migrations on a copy of a database made at the end of M13 | progress unchanged; backfill right for one child counted by hand |
| 3 | `pnpm api:generate`, then `git status` | no change |
| 4 | `pnpm test` | all pass |
| 5 | Sync of 200 events for a child with 5,000 stored events | under 500 ms locally |

## Report
