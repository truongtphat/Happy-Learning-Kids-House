---
category: delivery
title: "M13-04 Nunu's wardrobe: scarf, backpack and head items"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m13-plan.md
  - 08-delivery/roadmap-tasks.md
id: M13-04
milestone: M13
feature: M13-FA
type: build
wave: 3
depends_on: [M13-03]
model: main
owns: [packages/image-pipeline/, apps/kids/vite.config.ts, apps/kids/public/art/nunu/, apps/kids/src/shared/ui/nunu.ts, apps/kids/src/shared/ui/NunuPicture.tsx, apps/kids/src/shared/ui/nunu-outfit/]
---

# M13-04 Nunu's wardrobe: scarf, backpack and head items

## Goal
`NunuPicture` takes an optional outfit, for every pose.

## Files
| File | Purpose |
|---|---|
| `packages/image-pipeline/scripts/nunu-layers.ts`, `src/nunu-layers.ts` | cut the scarf and backpack out of a pose as gray layers |
| `packages/image-pipeline/nunu-outlines.json` | per pose: rough outline of the scarf |
| `apps/kids/public/art/nunu/<pose>-scarf-v1.webp`, `<pose>-backpack-v1.webp` | the layers, 3–5 KB each |
| `shared/ui/nunu.ts` | per pose: middle of the eyes, tilt, eye distance; whether layers exist |
| `apps/kids/vite.config.ts` | `dl-art-v1` keeps 120 files instead of 80 |
| `shared/ui/nunu-outfit/` | `DressedNunu.tsx` (lazy, only in lessons), `tint-layer.ts`, `HeadItem.tsx` (SVG crown and mask) |

## How (proven in the [prototype](../../../02-brand/scene-prototype/index.html))
- **Backpack:** pixels below the bird (`y > 190` of 480) with hue 165–250° and saturation > 0.1.
- **Scarf:** pixels inside the outline with hue > 27.5°, saturation > 0.38, brightness > 95. The outline is needed because shaded folds are close to the fur color.
- **Clean up the scarf, in this order:** grow twice, shrink twice, fill holes under 300 px, drop specks under 50 px, grow once, then a 3 × 3 average as the soft edge.
- **Gray layer:** brightness = 0.3 R + 0.59 G + 0.11 B, scaled so the 80th percentile is 225; WebP quality 85.
- **Show:** draw the pose on a canvas, then each layer multiplied by its color and masked by itself. The original color skips its layer.
- **Head items:** SVG placed by the eye position, tilted and scaled with the eye distance (104 px = 1).
- Reuse the eye positions and layers of think, clap and thumb from the prototype; add wave, point and stand. `sleep` has no outfit.

## Values from the prototype
| Pose | Width × height | Middle of the eyes | Tilt | Eye distance |
|---|---|---|---|---|
| `think` | 270 × 480 | 157, 134 | -13° | 103 |
| `clap` | 266 × 480 | 97, 136 | 6° | 105 |
| `thumb` | 316 × 480 | 147, 133 | 0° | 104 |

| Scarf | Color | Backpack | Color |
|---|---|---|---|
| `mustard` | original | `blue` | original |
| `coral` | `#d98573` | `green` | `#7d9f6e` |
| `teal` | `#5f9a96` | `rose` | `#c98585` |
| `lilac` | `#a98bc0` | `plum` | `#8b769f` |
| `cream` | `#e9dfc8` | `sand` | `#c9a874` |

`nunu-outlines.json` starts with these outlines. Each is a list of polygons, `[x, y, x, y, …]`; a point in the pose is `x / 3 + 20`, `y / 3 + 200`.
```json
{
  "think": [[95,85,150,135,300,162,470,162,520,145,520,190,580,225,595,300,622,395,505,428,500,298,420,303,300,272,200,218,95,162],[622,85,658,85,658,150,640,150]],
  "clap": [[22,80,90,140,240,168,420,143,560,62,580,78,580,160,480,180,360,228,290,274,250,200,215,185,160,225,90,200,22,165],[225,365,290,385,352,425,352,450,222,455]],
  "thumb": [[95,85,150,135,330,178,480,183,600,130,652,82,655,130,610,200,612,270,632,405,520,432,508,292,440,307,330,282,230,227,95,162]]
}
```
The finished layers of these poses are in the prototype's `art/` folder (`*-scarf.webp`, `*-bag.webp`): move them, do not make them again. Crown and mask shapes: `clothes()` in the prototype, copied as they are.

```tsx
type Outfit = Scene['outfit'];
<NunuPicture pose="think" label="Nunu" outfit={outfit} />   // DressedNunu is loaded only when outfit is set
export function tintLayer(layer: CanvasImageSource, color: string, width: number, height: number): HTMLCanvasElement
// draw layer → 'multiply' fill with color → 'destination-in' draw layer again
```

## Rules
- Without an outfit `NunuPicture` stays exactly as it is: an `img`, no canvas, no extra download.
- While layers load, or if they fail, the undressed pose is shown. No jump in size.
- The label is read once, not per layer.

## Tests to write
| Test file | Asserts |
|---|---|
| `image-pipeline/src/nunu-layers.test.ts` | on a small drawn picture: finds blue and mustard, leaves fur, keeps the size |
| `nunu-outfit/tint-layer.test.ts` | color math; original color changes nothing |
| `NunuPicture.test.tsx` | no outfit → one `img`; outfit → one label, head item present; failed layer → pose still shown |

## Static checks
As M13-03. By eye: every pose × every color on a light and a dark background, no fringe.

## Report
Built 2026-12-23. Kids 539 and image-pipeline 17 tests pass.

- `think`, `clap` and `thumb` use the prototype's layers; `wave`, `point` and `stand` are new, made with `pnpm --filter @dreamylearn/image-pipeline nunu-layers <artDir> <pose>`. The script reproduces the prototype's layers (96–97 % overlap).
- "Brightness > 95" of the scarf recipe means the strongest channel, not the weighted gray; otherwise dark folds are missed.
- `nunu-outlines.json` stores pixels of the pose instead of the `x / 3 + 20` form, so new outlines can be read off a grid.
- The pose is an `img` with the tinted layers on a canvas over it. A missing layer or code file therefore always leaves the undressed Nunu.
