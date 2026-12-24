---
category: delivery
title: "M14-03 Drawing engine"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-03
milestone: M14
feature: M14-FB
type: build
wave: 2
depends_on: [M14-00]
model: main
owns: [apps/kids/src/features/art-corner/engine/]
---

# M14-03 Drawing engine

## Goal
The prototype's crayon as small, tested modules without React. The feel was approved: **do not change a value**.

## Files
| File | Purpose |
|---|---|
| `engine/crayon.ts` | paper grain, crayon tip, stamping, eraser |
| `engine/stroke-path.ts` | pure: points along the way of the hand |
| `engine/history.ts` | undo and redo |
| `engine/zoom.ts` | pure: zoom and move, kept inside the paper |
| `engine/pointers.ts` | which finger draws, two-finger zoom, resting hand |
| `engine/drawing-engine.ts` | ties them together |

## Values
| What | Value |
|---|---|
| Paper | 1400 × 1400, color `#fffefb` |
| Layers | `paint` (shown), `before` (copy at the start of a stroke), `wet` (the current stamps); lines as a picture on top |
| Distance between stamps | the larger of 2 and 0.11 × size |
| Stamp width | size × (0.72 + 0.5 × pressure); pressure 0.5 for finger and mouse |
| Stamp strength | 0.13 + 0.17 × pressure |
| Stamp shift | random, up to 2.5 % of the size; none for the eraser |
| Tip | round, full color to 0, 88 % at 0.72 of the radius, clear at the edge |
| Grain | 300 × 300 tile: noise averaged with radius 1 (f) and 3 (g); `v = 0.5 + 2.1 (f - 0.5) + 3.2 (g - 0.5)`; opacity `(v - 0.2) × 1.5`, from 0.07 to 1 |
| Eraser | strength 0.5, no grain, `destination-out` |
| Way | quadratic curves through the middle of each two points |
| Undo | 40 steps, 24 million points together |
| Zoom | 1 to 4; buttons × 1.6, below 1.1 snaps to 1 |
| Two fingers | the second within 250 ms of the first; the mark begun is taken back |

**Change to the prototype:** the noise comes from a fixed seed, so a drawing continued tomorrow has the same paper.

## Interface
```ts
export interface DrawingEngine {
  setCrayon(crayon: { color: string; size: number; erasing: boolean }): void;
  undo(): void; redo(): void;
  zoomBy(factor: number): void;
  /** Resolves when no finger is down. */
  whenIdle(): Promise<void>;
  /** Parts of the paper changed since the last call. */
  takeChangedTiles(): TileIndex[];
  readTile(index: TileIndex): Promise<Blob | null>;       // null: nothing painted there
  load(tiles: readonly (Blob | null)[]): Promise<void>;
  destroy(): void;
}
export function createDrawingEngine(paper: HTMLElement, canvas: HTMLCanvasElement, onChange: (state: EngineState) => void): DrawingEngine
// EngineState: { canUndo, canRedo, zoom }
```
**Tiles:** the paper is 4 × 4 parts of 350 × 350. A stroke, undo and redo mark the parts they touch. A tile is WebP at 0.9 where the browser can write it, else PNG (iPads).

## Rules
- All points of one browser event are drawn together (`getCoalescedEvents`, with a fallback).
- With a pen in use, fingers do not draw. A cancelled pointer ends the stroke as if lifted.
- `touch-action: none` on the paper only. The page does not scroll or zoom.
- `destroy` removes every listener and frees the canvases (width 0), which iPads need.

## Tests to write
| Test file | Asserts |
|---|---|
| `stroke-path.test.ts` | even distance at slow and fast speed; straight stays straight; a tap gives one point; rest distance carried over |
| `history.test.ts` | 41st step drops the first; large strokes drop earlier; a new stroke clears redo |
| `zoom.test.ts` | never outside the paper; pinch keeps the point between the fingers |
| `pointers.test.ts` | late second finger ignored; two together zoom; finger beside a pen ignored; cancel |
| `drawing-engine` in the browser (M14-TB) | undo and redo restore exact pixels |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0.

## Report

Done 2026-12-25. Same values as the prototype. Differences, none of them visible in a stroke:
- Three more small modules: `paper.ts`, `tiles.ts`, `layers.ts`.
- Zoom is counted in paper widths, so turning the tablet keeps the same part in view.
- A finger that the browser loses without telling (`lostpointercapture`) ends the stroke.
- A mark taken back by a zoom counts as changed, because a save may have read it.
- The first half step of a fast stroke is uneven, as in the prototype; the test starts after it.
- After a pen was used, fingers do not draw until the drawing is opened again, as in the prototype. To watch on a real tablet.
