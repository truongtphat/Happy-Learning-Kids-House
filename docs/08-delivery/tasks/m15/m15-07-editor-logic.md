---
category: delivery
title: "M15-07 Studio: editor logic"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-07
milestone: M15
feature: M15-FC
type: build
wave: 4
depends_on: [M15-06]
model: main
owns: [apps/admin/src/features/scenes/editor/logic/]
---

# M15-07 Studio: editor logic

## Goal
Everything the editor does, as pure functions, before there is a screen.

## Files
| File | Purpose |
|---|---|
| `scene-ops.ts` | add, remove, move, resize, turn, mirror, order, movement, places on phones, outfit, celebration, background |
| `geometry.ts` | px on the screen ↔ % of the play area; what the card covers |
| `use-scene-history.ts` | undo and redo, 50 steps |
| `use-scene-autosave.ts` | saves the draft |

```ts
type Screen = 'wide' | 'phone';
export function moveFriend(scene: SceneDraft, id: string, to: { x: number; bottom: number }, screen: Screen): SceneDraft
export function resizeFriend(scene: SceneDraft, id: string, width: number, screen: Screen): SceneDraft
export function toPlace(rect: DOMRectReadOnly, playArea: DOMRectReadOnly): { x: number; bottom: number; width: number }
export function coveredByCard(friend: DOMRectReadOnly, card: DOMRectReadOnly): 'no' | 'partly' | 'fully'
```

## Rules
- Values are rounded to 0.1 and kept inside the limits of the format. Feet stay on the ground: moving changes `bottom`, not a value from the top.
- **Computer and tablet sideways share the wide place; phone and upright tablet share the phone place**, exactly as `LessonFrame` switches (1024 px).
- A new friend gets both places: wide beside Nunu, phone at the right of Nunu when fewer than two are shown there, else hidden.
- One drag is one undo step. Turning a slider too.
- **Autosave:** 1 s after the last change, one at a time. No connection: tries again after 5, 15 and 60 s and warns before closing. 409: stop saving and ask; "Load the newer one" replaces the draft, "Keep mine" saves mine as a copy.

## Tests to write
| Test file | Asserts |
|---|---|
| `scene-ops.test.ts` | each action; seventh friend refused; limits; phone and wide are independent |
| `geometry.test.ts` | there and back gives the same place; covered partly and fully |
| `use-scene-history.test.ts` | drag is one step; 51st drops the first; new change clears redo |
| `use-scene-autosave.test.ts` | waits; retries; conflict; changes made while saving are saved next |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0.

## Report
Done 2026-12-25. 22 new tests pass; typecheck, lint and format are clean.
- The saving itself is in `scene-autosave.ts`, outside React; `use-scene-autosave.ts` connects it to the screen. `saveAll()` saves at once before publishing.
- Resizing grows to both sides, so the feet stay in the middle.
- A server error or "too many requests" is tried again like a missing connection. A refused scene is not sent again until something changes.
- "Load the newer one" and "Keep mine" are actions of the screen (M15-08); `accept()` continues after either.
- Known limit: if a save arrives but its answer is lost, the next try looks like a change from another window. Nothing is lost, the question is only unnecessary.
