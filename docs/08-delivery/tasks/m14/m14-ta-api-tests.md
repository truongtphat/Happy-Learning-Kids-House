---
category: delivery
title: "M14-TA Gate: API for record, pictures and crayons"
status: done
updated: 2026-12-25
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

Run on 2026-12-25 by the main agent. All pass.
| # | Result |
|---|---|
| 1 | 608 of 608 |
| 2 | Copy of a database from the end of M13 (4 children, 40 events): `lesson_progress` and `progress_event` have the same checksum before and after. One child counted by hand: 2 visits, 5 questions, 5 right at the first try, time unknown, as stored |
| 3 | No change |
| 4 | All pass. One run failed first: two Vietnamese texts lacked their `_one` form, fixed |
| 5 | 50 to 84 ms (nine syncs of 200 events, 5,000 or more stored). The lesson record with 30 lessons took 8 ms |
