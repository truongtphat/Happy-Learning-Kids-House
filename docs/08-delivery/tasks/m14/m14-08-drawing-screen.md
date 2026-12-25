---
category: delivery
title: "M14-08 Kids: drawing screen"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-08
milestone: M14
feature: M14-FB
type: build
wave: 4
depends_on: [M14-06, M14-07]
model: main
owns: [apps/kids/src/features/art-corner/desk/, packages/ui/src/components/Icon/, packages/ui/src/theme.css, apps/kids/src/app/routes.tsx]
---

# M14-08 Kids: drawing screen

## Goal
The desk of the prototype as real components. **It ends with your try on a real tablet.**

## Files
| File | Purpose |
|---|---|
| `desk/DrawingScreen.tsx` | loads the picture or drawing, owns `use-drawing` |
| `desk/Paper.tsx` | canvas, lines, mouse ring; starts and ends the engine |
| `desk/ToolRail.tsx`, `CrayonBox.tsx`, `CrayonShape.tsx`, `EraserShape.tsx` | tools |
| `desk/color-name.ts` | nearest of 22 named colors |
| `packages/ui` icons | `undo`, `redo`, `zoomIn`, `zoomOut`, `bin` (paths in the prototype's `I`) |
| `app/routes.tsx` | `/draw/new/:pictureId`, `/draw/:drawingId`, lazy |

## Layout from the prototype
| Screen | Tools | Crayons |
|---|---|---|
| Wide | left, 2 columns of 64 px; Back over both | right, 2 columns of 64 px, crayons lying down, tip to the paper; chosen one slides out |
| Upright | rows under the paper: 6 tools, then sizes | boxes in one row, then 2 rows of 6 standing crayons |
| Flat phone (height ≤ 480 px) | left, 3 columns of 56 px | right, 3 columns of 56 px, boxes beside them |

- Paper: as large as fits, square, on a desk color between `surface-muted` and `border` (a new palette token, not a raw color).
- Upright on 375 × 667 the paper is about 290 px wide. That is the smallest allowed.
- Chosen crayon: white card and ink border, so it is not shown by color alone. Size dots show the current color and never touch their border.
- Mouse: a ring as large as the crayon. Touch and pen: no ring.

## Rules
- React never re-renders during a stroke; the engine draws alone.
- Crayons are a radio group with color names; sizes and boxes are pressed buttons with labels.
- `prefers-reduced-motion`: crayons change place without sliding.
- No picture on the device and offline: the message `draw.loadError`, with a way back.

## Your check (about 10 minutes, before M14-09)
With finger and, if there is one, a pen: is the color right under the finger? Does a resting hand leave marks? Does zoom feel natural? Is it smooth after five minutes? If it is slow, the paper becomes 1000 points and the check is repeated.

## Tests to write
| Test file | Asserts |
|---|---|
| `DrawingScreen.test.tsx` | tools have names; undo is off at the start; eraser on and off; chosen color hidden by a new file → first color |
| `color-name.test.ts` | the 36 colors of the first boxes get sensible names |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0. `pnpm --filter kids build` and `size` → ≤ 150 KB. `ux-review` skill at 375 × 667, 390 × 844, 780 × 375, 820 × 1180, 1180 × 820 and 1366 × 768.

## Report

Done 2026-12-25, except your try on a real tablet: it is a follow-up in [status](../../status.md), because this milestone is built without stops.
- The address of a new drawing is `/draw/new/:pictureId/:drawingId`. The id is chosen in the gallery, so a page that the tablet loads again finds the drawing.
- Color names compare colors as the eye sees them (Oklab, hue before lightness). With plain RGB the soft green was called "gray".
- Crayons are real radio buttons, so arrow keys work without own code.
- Until the app is closed, the next picture starts with the crayon used last.
- Paper on 375 × 667: 347 px, more than planned.
- First screen of the kids app: 139.1 KB (limit 150).
- The browser tests found one serious fault that the unit tests had not: nothing was saved, because a dynamic import ended the transaction. Fixed; the rule is in [system flows](../../../04-architecture/system-flows.md#drawing).
