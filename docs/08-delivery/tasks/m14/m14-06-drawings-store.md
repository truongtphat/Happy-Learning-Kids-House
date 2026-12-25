---
category: delivery
title: "M14-06 Kids: drawings on the device"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-06
milestone: M14
feature: M14-FB
type: build
wave: 3
depends_on: [M14-02, M14-03]
model: main
owns: [apps/kids/src/features/art-corner/drawings/, apps/kids/src/features/progress/db.ts, apps/kids/src/features/progress/clear-account-data.ts]
---

# M14-06 Kids: drawings on the device

## Goal
A drawing is never lost by accident and never leaves the device.

## Files
| File | Purpose |
|---|---|
| `progress/db.ts` | version 3: `drawings: 'id, [childId+updatedAt]'`, `drawingTiles: '[drawingId+index], drawingId'` |
| `art-corner/drawings/drawings-store.ts` | list, load, save, throw away, count |
| `art-corner/drawings/use-drawing.ts` | connects engine and store; saves by itself |
| `progress/clear-account-data.ts` | deletes both tables' rows of a child |

## Data
```ts
type Drawing = {
  id: string; childId: string;
  pictureId: string | null;         // null: blank page
  name: LocalizedText | null;       // copied, so a removed picture keeps its name
  lines: Blob | null;               // copied, so started work never changes
  thumbnail: Blob;                  // 360 × 360, WebP or PNG
  createdAt: string; updatedAt: string; lastWorkedOn: string;   // local date
};
type DrawingTile = { drawingId: string; index: number; image: Blob };   // empty tiles have no row
```

## Rules
- **When:** 2 s after the last stroke, on back, when the page is hidden, before a break, at the time limit. One save at a time; changes made meanwhile are saved next.
- Changed tiles, thumbnail and dates go into one transaction: a closed tablet leaves the last complete state.
- A new drawing gets its row with its first stroke. Looking at a picture leaves no empty drawing.
- The gallery reads only `drawings`, never tiles.
- 30 per child. `navigator.storage.persist()` is asked once, at the first saved drawing.
- Storage full or not available: drawing goes on, one calm message (`draw.notSaved`), no endless retries.
- Everything is stored under the active child. Two children on one tablet never see each other's drawings.

## Tests to write
| Test file | Asserts |
|---|---|
| `drawings-store.test.ts` | save and load give the same tiles; only changed tiles written; 31st refused; per child; full storage |
| `use-drawing.test.ts` | saves after 2 s and on leaving; no row without a stroke; strokes during a save are not lost |
| `clear-account-data.test.ts` | drawings of a deleted child are gone, of the linked child kept |
| `db.test.ts` | a version 2 database keeps its progress |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0.

## Report
Done 2026-12-25.
- Saving is split in two: `drawing-saver.ts` (when and in which order, without React) and `use-drawing.ts` (engine and page events).
- Added: a drawing that was thrown away, or whose child was removed from this device, is never brought back by a late save.
- Added: a stored drawing that cannot be read opens no empty paper, because the first stroke would replace it.
- After a failed save the parts stay marked and are tried again with the next stroke.
