---
category: delivery
title: "M14-09 Kids: Art corner on the map, gallery, limits"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-09
milestone: M14
feature: M14-FB
type: build
wave: 5
depends_on: [M14-07, M14-08]
model: main
owns: [apps/kids/src/features/art-corner/, apps/kids/src/features/world-map/, apps/kids/src/features/packs/, apps/kids/src/features/time-limit/, apps/kids/src/app/routes.tsx]
---

# M14-09 Kids: Art corner on the map, gallery, limits

## Goal
A child finds the Art corner, starts or continues, and stops kindly when time is up.

## Files
| File | Purpose |
|---|---|
| `world-map/island-places.ts`, `WorldMap.tsx` | place `art`: left 84, top 19, width 14, height 18 (% of the map); raft picture, compact label, no stars |
| `packs/load-art-corner.ts`, `pack-urls.ts` | `art-corner.json` network-first, pictures cache-first |
| `art-corner/ArtCornerScreen.tsx`, `PictureGrid.tsx`, `MyDrawings.tsx` | gallery |
| `art-corner/use-session-end.ts` | checks time limit and access once a minute |
| `art-corner/SessionEndCard.tsx` | the calm card |
| `app/routes.tsx` | `/draw`, lazy |

## Rules
- `useAccessGuard` and `useTimeUpRedirect` on both screens, as in lessons. Without an account the demo stays lessons only; the raft is not shown.
- **Session end:** wait for `whenIdle`, save, show the card, then `/time-up` or `/waiting`. The break reminder also waits for `whenIdle`.
- Nunu never stands at the raft: "Next" always leads to a lesson.
- Picture cards: 2 columns on phones, up to 5 on wide screens, at least 140 px. Name under each picture. "Throw away" asks inside the card; focus goes to "Keep it".
- At 30 drawings, a new one first shows `draw.full` above "My drawings". Continuing still works.
- After the first visit all shown pictures are fetched in the background, but not with data saver.
- Thumbnail addresses are released when the screen closes.
- Raft picture ≤ 30 KB. On flat phones it must not touch the Stickers button; if it does, move it lower before trying anything else.

## Tests to write
| Test file | Asserts |
|---|---|
| `ArtCornerScreen.test.tsx` | blank page first; newest drawing first; throw away and keep; folder full; removed picture still opens |
| `use-session-end.test.ts` | waits for the finger; saves before leaving; access ended → waiting screen |
| `load-art-corner.test.ts` | offline from the cache; damaged file → error with retry |
| `WorldMapScreen.test.tsx` | raft with a child, not in the demo; no overlap with other places |

## Static checks
As M14-08.

## Report

Done 2026-12-25.
- On a phone held sideways the raft lay under the stickers button, so it moved lower: left 85.5, top 37.5, width 13, height 17. The touch area of Stories begins a little lower for it.
- The raft is a simple drawing of our own (`public/art/art-raft-v1.svg`, 2 KB) until your picture from M14-01 is there.
- The break waits through `eye-health/break-gate.ts`; without an open drawing it comes at once, as before.
- `QuietDialog` is shared by the break and the card at the end of the time.
