---
category: delivery
title: "M15-09 Studio: pictures, movement, celebration, outfit"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-09
milestone: M15
feature: M15-FC
type: build
wave: 6
depends_on: [M15-08]
model: main
owns: [apps/admin/src/features/scenes/editor/panels/, apps/admin/src/features/media/]
---

# M15-09 Studio: pictures, movement, celebration, outfit

## Goal
The rest of the editor: everything that is chosen instead of dragged.

## Files
| File | Purpose |
|---|---|
| `panels/PicturePanel.tsx` | background and friends from the library: search, upload, add |
| `panels/prepare-picture.ts`, `remove-white.ts` | shrink, save as WebP, white → see-through |
| `panels/FriendPanel.tsx` | size, turn, mirror, movement, order, phones, remove |
| `panels/ScenePanel.tsx` | names, celebration, crossing picture |
| `panels/OutfitPanel.tsx` | head item, scarf, backpack |

## How
- With an object chosen the right side shows `FriendPanel`, else `ScenePanel` and `OutfitPanel`.
- **Colors** of scarf and backpack are round buttons with names, as in the prototype. Head items are a list of names; the result is seen on Nunu at once.
- **Uploading:** background 1600 px wide, at most 120 KB; friend 512 px high, at most 25 KB. WebP quality 0.85, then 0.75, 0.65; still too large → a clear message. Where the browser cannot write WebP (Safari), the upload says to use Chrome or Edge.
- **Removing white:** starts at the four edges and follows only connected points whose three values are all above 238; edge softened by one pixel. White inside the figure (eyes, belly) stays. Before and after are shown; it can be switched off.
- Every number has both a slider and a field.
- Taking away the background shows the plain screen color, never a broken picture.
- The panel shows the total size: "142 of 200 KB".

## Tests to write
| Test file | Asserts |
|---|---|
| `remove-white.test.ts` | outside clear, white eye inside stays, soft edge |
| `prepare-picture.test.ts` | sizes, tries lower quality, gives up clearly |
| `panels.test.tsx` | each choice changes the draft; names are read; crossing picture can be cleared |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0. `i18n-check` skill.

## Report
Done 2026-12-25. Tried in the browser with the real API: a drawing with white eyes uploaded, white around it removed and the eyes kept, placed, set to hop.
- **The library opens in a window** instead of standing at the left, so the scene keeps its size.
- A friend picture fits into 512 × 512; `encodeWithin` tries the three qualities.
- A new friend takes a free place beside Nunu and is chosen at once.
- `MediaPicture` cut pictures off at the bottom, in the media library too. Fixed.
- **New texts to read:** `scenes.panel`, `scenes.colors` and three errors (`cannotPrepare`, `tooDetailed`, `wrongFile`).
