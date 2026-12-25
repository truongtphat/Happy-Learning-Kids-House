---
category: delivery
title: "M15-08 Studio: editor canvas"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-08
milestone: M15
feature: M15-FC
type: build
wave: 5
depends_on: [M15-03, M15-04, M15-07]
model: main
owns: [apps/admin/src/features/scenes/editor/canvas/, apps/admin/src/features/scenes/editor/SceneEditorScreen.tsx]
---

# M15-08 Studio: editor canvas

## Goal
Move, resize and turn friends directly on the real lesson screen. **It ends with your try.**

## Files
| File | Purpose |
|---|---|
| `editor/SceneEditorScreen.tsx` | page: top bar, canvas, place for the side panels |
| `canvas/SceneFrame.tsx` | the kids app in a frame at real size, scaled down to fit |
| `canvas/use-scene-frame.ts` | messages to and from the frame |
| `canvas/HandleLayer.tsx`, `FriendHandle.tsx` | outlines and handles over the frame |
| `canvas/use-drag.ts` | pointer and keyboard |

## Screens to choose
| Button | Size of the frame |
|---|---|
| Computer | 1366 × 768 |
| Tablet | 820 × 1180 |
| Phone | 390 × 844 |

## Rules
- The frame gets no pointer events; the layer above takes them. Positions come from `preview-layout`, divided by the scale.
- Handles: 44 px to touch, 12 px to see. Move anywhere on the object; resize at a corner, keeping its shape; turn with the handle above it, snapping to 0° within 3°.
- The outline moves at once; the scene is sent once per frame of the screen.
- **Keyboard:** Tab goes through the objects in order; arrows 1 %, with Shift 5 %; `+` `-` size; `[` `]` order; Delete removes; Escape lets go. Each object is a button with a name ("Bird, friend 1 of 2"), and changes are announced.
- An object behind the card: dashed outline and a warning text, not only a color.
- Nunu and the card have no handles.
- "Right answer" plays the real celebration; handles are hidden meanwhile. With reduced motion a note says why nothing moves.
- Below 900 px width the Studio shows the scene and its settings, but dragging is meant for larger screens.
- If the frame does not answer in 15 s: a message with "Try again", as in the lesson preview.

## Your check (10 minutes, before M15-09)
Open a copy of the forest. Move the bird, make it larger, look at the phone, play the right answer. Is it clear what can be moved? Does the picture follow well?

## Tests to write
| Test file | Asserts |
|---|---|
| `use-scene-frame.test.ts` | sends only after ready; again after a reload; pictures once; other senders ignored |
| `FriendHandle.test.tsx` | keyboard, names, announcement |
| `use-drag.test.ts` | scaled frame; pointer cancelled → old place |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0.

## From M15-03
- Send `moment` only when a moment button is pressed; leave it out while dragging.
- An upright tablet shows `phonePlace`. Decide by `preview-layout`: card above Nunu → `phonePlace`, card beside Nunu → `place`.
- Send each picture once; the preview keeps it.

## Report
Done 2026-12-25. 386 Studio and 12 import tests pass; the editor has no WCAG A/AA violations in both languages at three sizes. Tried in the browser with the real API: drag, resize, turn, phone, tablet, right answer. Handles are within 0.1 px of the friend the kids app draws.
- `SceneEditorScreen.tsx` loads; `SceneEditor.tsx` holds undo, saving and the question after a change in another window.
- `handle-math.ts` has the sums for resizing and turning a friend that is already turned.
- Cancelling a drag puts the old place back (`cancelGesture` in the history). Holding an arrow key is one undo step.
- Imported pictures have readable names now ("bird (Forest)"), because the editor reads them aloud. **A database imported earlier keeps the old names.**
- **Your try follows after the merge** ([decision](../../../06-decisions/decision-log.md)); it is on the list in the status.
- **New texts to read:** `scenes.canvas` and `scenes.conflict`.
