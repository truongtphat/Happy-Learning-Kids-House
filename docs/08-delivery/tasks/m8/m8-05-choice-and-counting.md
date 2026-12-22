---
category: delivery
title: "M8-05 Choice, listening and counting activities"
status: done
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M8-05
milestone: M8
feature: M8-FB
type: build
wave: 4
depends_on: [M8-04]
model: main
owns: [apps/kids/src/features/activities/shared/, apps/kids/src/features/activities/tap-choice/, apps/kids/src/features/activities/listen-and-pick/, apps/kids/src/features/activities/count-objects/]
---

# M8-05 Choice, listening and counting activities

## Goal
Large answers that fit every phone, and counting by touch, as the lesson hints already say ("Touch each apple as you count").

## Changes
| Part | Change |
|---|---|
| `ChoiceGrid` | 2 or 3 answers in one row on every size; 4 text answers in one row, 4 pictures or long words 2×2 on phones |
| `ItemPicture` | Sizes follow the space of the activity (container width), not the window |
| `CountObjectsView` | Each object is a button. A tap gives it the next number (1, 2, 3 …), a second tap takes the number away and the others close the gap. The numbers are only a help: they are never checked, saved or sent |
| `ListenAndPickView` | Large round listen button; the text still appears only when there is no sound |

- Accessible name of an object: its name, plus its number when counted. The answer buttons keep their exact names (`"3"`), so the e2e helper still finds them; if both match, scope the helper to the answers.
- New text: none.

## Tests to write
| Test file | Asserts |
|---|---|
| `CountObjectsView.test.tsx` | tapping numbers in order; untapping renumbers; tapping never changes the answer; numbers clear for the next activity |
| `ChoiceGrid.test.tsx` | column rules for 2, 3 and 4 answers |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
Done 2026-12-22. Found at the gate: symbols that are a group (`⭐⭐⭐⭐⭐`, `🦆🦆🦆🦆`) were sized like one picture and did not fit. `ItemPicture` now shows groups smaller and lets them wrap. A space in a symbol (`🐟 🐟🐟🐟`) starts a new line, so "2 and 2" and "1 and 3" never look the same.
