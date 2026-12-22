---
category: delivery
title: "M9-03 Island path with stones"
status: todo
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M9-03
milestone: M9
feature: M9-FA
type: build
wave: 3
depends_on: [M9-02]
model: main
owns: [apps/kids/src/features/island/]
---

# M9-03 Island path with stones

## Goal
Lessons are stones on a winding path instead of rows in a list.

## Changes
| Part | Change |
|---|---|
| `IslandScreen` | ≥ 900 px: island art left, path right. Below: art on top, path on a plain sheet over it. `NextLessonBar` always visible at the bottom |
| `LessonPath` | Round numbered stones, ≥ 88 px, stars and title under them; the next lesson is blue with Nunu next to it; finished ones are golden. The rows alternate direction |
| Dotted line (new `path-line.ts`) | An SVG behind the stones. The points are calculated by a pure function from the number of columns, not measured on the page |

## Rules
- Nothing is locked: every stone opens its lesson.
- Reading order and Tab order follow the lesson numbers, also where a row runs right to left.
- "You are here" is part of the accessible name of the next stone, not only a color.
- Long Vietnamese titles wrap to at most three lines and never cover the next stone.
- Prefetching the next lessons stays exactly as it is.

## Tests to write
| Test file | Asserts |
|---|---|
| `IslandScreen.test.tsx` | existing cases stay; the next stone says "You are here" |
| `path-line.test.ts` | 1, 2, 5 and 8 lessons with 2, 3 and 4 columns; the direction alternates |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
_Filled in when the card is done._
