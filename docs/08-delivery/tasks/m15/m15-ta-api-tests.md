---
category: delivery
title: "M15-TA Gate: scenes API"
status: todo
updated: 2026-12-24
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-TA
milestone: M15
feature: M15-FA
type: test
wave: 4
depends_on: [M15-02, M15-05]
model: main
owns: [api/tests/]
---

# M15-TA Gate: scenes API

## Goal
Prove the API before the editor depends on it.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `dotnet test --solution api/DreamyLearn.slnx` (needs Docker) | all pass |
| 2 | Import into an empty database and into a copy from the end of M14 | two scenes, right islands; nothing else changed |
| 3 | Publish a lesson after the import | the catalog still has both scenes |
| 4 | The published files opened by `loadScene` in a test | valid |
| 5 | `pnpm api:generate`, then `git status` | no change |
| 6 | `pnpm test` | all pass |

## Report
