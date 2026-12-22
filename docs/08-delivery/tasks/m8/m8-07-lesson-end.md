---
category: delivery
title: "M8-07 Lesson end with 'Next lesson'"
status: done
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M8-07
milestone: M8
feature: M8-FB
type: build
wave: 4
depends_on: [M8-04]
model: main
owns: [apps/kids/src/features/lesson-player/completion/]
---

# M8-07 Lesson end with 'Next lesson'

## Goal
Celebrate briefly, then make the next lesson one tap away.

## Changes
| Part | Change |
|---|---|
| `CompletionView` | World map as the background, clapping Nunu, stars on a plain card. Whole celebration ≤ 2 s |
| `CompletionAction` | Main: "Next lesson" (first unfinished lesson of the island, else the one after this). Second: "Back to the island" |
| Last lesson of the island, or a demo lesson | Only the way back is shown, as the main button |
| `en.json`, `vi.json` | `completion.nextLesson` (Vietnamese needs the user's review). Add it after M8-04 is merged |

- Opening the next lesson goes through the normal route, so access and the daily time limit are checked as today.
- A new sticker is not shown here: stickers are given by the server at sync. Showing it is decided in M9.

## Tests to write
| Test file | Asserts |
|---|---|
| `completion` tests | next lesson chosen correctly; hidden for the demo and when all is done; stars announced |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
Done 2026-12-22. The next lesson is worked out while the child plays, so the end screen never waits. When every lesson is finished, the last lesson of the island only offers the way back.
