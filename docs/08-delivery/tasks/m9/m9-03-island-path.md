---
category: delivery
title: "M9-03 Island path with stones"
status: done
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
Done 2026-12-22. Lessons are stones on a winding path; the next one is blue with Nunu beside it, finished ones are golden.

- **Checked in the browser** on both islands in EN and VI at 375×667, 390×844, 820×1180, 1180×820, 1366×768, 667×375 and 1920×1080: stones ≥ 12 px apart, titles ≤ 3 lines, nothing scrolls sideways, the next stone is in view when the screen opens. Afterwards only the line breaks of the titles were balanced and a space was added for screen readers.
- **Tests:** unit 386, e2e journeys, access and axe 87. Axe found that the number and title read as one word; fixed. Kids JS 132.3 kB, first visit on simulated 3G 2.3 s.
- **Columns:** 4 from 640 px, 3 on phones and on phones held sideways, 2 below 360 px (`use-path-columns.ts`). Phones held sideways also show the art beside the path (new `beside` variant in `index.css`).
- **Prefetching** is the same; the next lesson is now only worked out once the progress is loaded.
- **Outside `owns`:** `index.css`, and an empty `scrollIntoView` in `vitest.setup.ts` (jsdom has none).
- **For M9-TA:** the size and gap checks were a temporary script and belong in `world.spec.ts`.
