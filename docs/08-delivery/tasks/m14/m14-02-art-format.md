---
category: delivery
title: "M14-02 Shared format and the first five pictures"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-02
milestone: M14
feature: M14-FA
type: build
wave: 2
depends_on: [M14-00]
model: main
owns: [packages/lesson-schema/, content/]
---

# M14-02 Shared format and the first five pictures

## Goal
One checked file tells the app which pictures, crayons and sizes exist. The app can be built with it before the API and the Studio are ready.

## Files
| File | Purpose |
|---|---|
| `packages/lesson-schema/src/art-corner.ts` | `artCornerSchema`, `validateArtCorner`, `COLORING_THEMES`, types |
| `content/art-corner/art-corner.json`, `pictures/*.webp` | first five pictures, three boxes, five sizes |
| `content/scripts/draw-coloring-pages.ts` | turns the prototype's `BUILT` drawings into 1400 × 1400 WebP, lines only |
| `content/src/build-packs.ts`, `scripts/validate-seed.ts` | copy to `packs/art-corner/`; check names, sizes, unused files |

## Format
```jsonc
{
  "schemaVersion": 1,
  "pictures": [{ "id": "fish", "name": { "en": "Under the sea", "vi": "Dưới biển" }, "theme": "sea", "image": "fish-1.webp" }],
  "boxes": [{ "id": "bright", "name": { "en": "Bright", "vi": "Rực rỡ" }, "colors": ["#d8433b", "…"] }],
  "sizes": [12, 24, 46, 80, 130]
}
```
| Box | Colors |
|---|---|
| `bright` Bright / Rực rỡ | `#d8433b #ee8a35 #f5cb3c #9cc74b #3f8f4f #6cbbe0 #2f62ae #7f55a5 #ec86ab #f2bd97 #8a5a37 #33302e` |
| `soft` Soft / Dịu nhẹ | `#f2a8a0 #f8c79b #fae7a0 #d3e5a4 #a5d3b0 #a9dcd6 #b5d9f0 #a9b8e3 #cbb4e0 #f3bfd6 #dccbb8 #b9bec2` |
| `nature` Skin and nature / Màu da và thiên nhiên | `#fbdcc4 #efc09a #d99d70 #b5764a #83502f #53321f #6b7a3a #2f5d43 #a99a5b #c4693f #7d8a90 #f4f1ea` |

Themes: `friends`, `sea`, `garden`, `space`, `dinosaurs`, `farm`, `forest`, `other`.

## Rules
- 0–60 pictures; 1–6 boxes with 1–12 colors `#rrggbb`; 2–6 sizes from 6 to 180, rising. Ids unique. Image: flat `.webp` or `.png` name.
- The file holds only what children may see. Hidden pictures and boxes never leave the Studio.
- An image name never gets new content: a changed picture gets a new name. So pictures are cache-first and `art-corner.json` is network-first.
- Pictures ≤ 100 KB; the build fails above that.

## Tests to write
| Test file | Asserts |
|---|---|
| `art-corner.test.ts` | the shipped file passes; 13 colors, 7 boxes, no box, falling sizes, `red`, `../a.webp` and double ids fail |
| `build-packs.test.ts` | files copied; missing, unused and too large pictures refused |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0. `pnpm --filter @dreamylearn/content validate` → no error.

## Report

Done 2026-12-25. The five drawings are 50 to 64 KB each.
- The drawings live in `content/src/coloring-drawings.ts`; reading and copying in `content/src/art-corner.ts`, with its tests next to it instead of in `build-packs.test.ts`.
- `pnpm --filter @dreamylearn/content draw-coloring-pages` draws them again. A changed drawing needs a new number in its file name.
