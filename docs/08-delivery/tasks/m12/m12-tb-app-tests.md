---
category: delivery
title: "M12-TB Gate: paths and supervision in the app"
status: in-progress
updated: 2026-12-23
related:
  - 08-delivery/m12-plan.md
  - 08-delivery/roadmap-tasks.md
id: M12-TB
milestone: M12
feature: M12-FC
type: test
wave: 8
depends_on: [M12-05, M12-06, M12-07]
model: main
owns: [apps/kids/e2e/, apps/kids/e2e-stack/]
---

# M12-TB Gate: paths and supervision in the app

## Goal
Prove the whole way, from the parent's idea to the child's lesson and back to the parent's view.

## Before the run
- `e2e-stack/learning-path.spec.ts`: a parent makes a path of three lessons from two subjects and gives it to a child; the child's linked device receives it, goes offline, finishes a lesson, gets the next one, comes back online; the parent sees "1 of 3 lessons".
- `e2e-stack/play-time.spec.ts`: time on two devices is added up; a day played offline appears after the next sync; the daily limit is reached by both together.
- `world.spec.ts`: boat marker at every size, by touch and keyboard, not touching an island. `a11y.spec.ts`: axe on `/path`, Paths, editor and Progress, EN and VI.
- Never weaken a check.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `dotnet test api/DreamyLearn.slnx` (needs Docker) | all pass |
| 2 | `pnpm test` | all pass |
| 3 | i18n check (`i18n-check` skill) | EN and VI match, none unused |
| 4 | `pnpm --filter kids build`, then `size` | ≤ 150 KB |
| 5 | `pnpm --filter kids e2e` | all pass |
| 6 | 3G test alone | first visit ≤ 3 s, repeat visit ≤ 1 s |
| 7 | `pnpm --filter kids e2e:stack` (needs Docker) | all pass |
| 8 | `ux-review` skill on every new or changed screen | checklist clean |

## Report
