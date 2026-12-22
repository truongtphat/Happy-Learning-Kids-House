---
category: delivery
title: "M8-06 Matching and ordering activities"
status: done
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M8-06
milestone: M8
feature: M8-FB
type: build
wave: 4
depends_on: [M8-04]
model: main
owns: [apps/kids/src/features/activities/drag-match/, apps/kids/src/features/activities/sequence/]
---

# M8-06 Matching and ordering activities

## Goal
Both activities fit a small phone without scrolling and stay calm while the child works.

## Changes
| Part | Change |
|---|---|
| `DragMatchView` | Items in one row, targets in one row under them, each with an empty place. A used item stays in its spot, faded, so the row never jumps. Dragging, tapping and `data-item-id` / `data-target-id` stay |
| `SequenceView` | Numbered places in one row, items in one row; used items stay faded |
| After "try again" | Only the wrong places are marked, with an icon as well as a color |
| Help lines (`dragHelp`, `sequenceHelp`) | Kept for screen readers; hidden from view on phones |

## Rules
- The answer format and checks do not change.
- Four pairs on a 360 px phone must keep targets ≥ 56 px wide with ≥ 8 px between them. This is under the 12 px rule: record it in `ux-ui-guidelines.md` §3 as an exception for matching and ordering.

## Tests to write
| Test file | Asserts |
|---|---|
| `DragMatchView.test.tsx` | tap and drag both place; a used item cannot be placed twice; only wrong places are marked |
| `SequenceView.test.tsx` | place, take back, order kept |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
Done 2026-12-22. The 8 px spacing exception is recorded in `ux-ui-guidelines.md` §3.
