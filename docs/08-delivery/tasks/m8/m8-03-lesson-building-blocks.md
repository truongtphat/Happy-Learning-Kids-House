---
category: delivery
title: "M8-03 Speech bubble, bottom bar, steps and answer tile"
status: done
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M8-03
milestone: M8
feature: M8-FA
type: build
wave: 2
depends_on: [M8-01, M8-02]
model: main
owns: [packages/ui/src/components/, packages/ui/src/contrast/, packages/ui/src/index.ts]
---

# M8-03 Speech bubble, bottom bar, steps and answer tile

## Goal
The shared parts that the new lesson screen is made of. Look: the prototype's lesson screens.

## Files
| Component | API and rules |
|---|---|
| `SpeechBubble` | `{ children, action? }`; card with a pointer to the left; the action is the round 🔊 button, ≥ 56 px |
| `BottomBar` | `{ tone: 'plain' \| 'correct' \| 'retry', message?, detail?, action? }`; always at the bottom; message has an icon as well as a color; keeps the same height in all three states |
| `ProgressSteps` | `{ total, current, label }`; done steps show a check, the current one is wider |
| `ChoiceTile` (change) | thicker bottom edge, pressed state moves down 3 px, result mark in the top-right corner, large text for labels of ≤ 3 characters |
| `TopBar` (change) | one `back` button; remove `onHome` and `homeLabel` once M8-04 no longer uses them |

- Tokens only. Add the pairs `ink` on `success-soft` and `retry-soft` for large text if they are missing, and `white` on `success` and `retry` (icons, 3:1).
- Motion ≤ 300 ms and off under `prefers-reduced-motion`.

## Tests to write
| Test file | Asserts |
|---|---|
| one test per component | roles and labels; the message is announced (`role="status"`); states never differ by color alone |
| `contrast-pairs.ts` | the new pairs pass |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
Done 2026-12-22. `SpeechBubble`, `BottomBar`, `ProgressSteps` added; `ChoiceTile` and `TopBar` changed as listed. `ProgressSteps` takes `done` instead of `current`. `TopBar` also takes `backIcon`, so an island shows Map. New theme variant `short` for windows up to 760 px high. All 19 contrast pairs pass.
