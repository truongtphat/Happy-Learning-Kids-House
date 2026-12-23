---
category: delivery
title: "M13-03 Scene format in the lesson schema"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m13-plan.md
  - 08-delivery/roadmap-tasks.md
id: M13-03
milestone: M13
feature: M13-FA
type: build
wave: 2
depends_on: [M13-00]
model: main
owns: [packages/lesson-schema/, docs/03-content/lesson-pack-format.md]
---

# M13-03 Scene format in the lesson schema

## Goal
One checked description of a scene, used by the app now and by the Studio and AI later.

## Files
| File | Purpose |
|---|---|
| `src/scene.ts` | `sceneSchema`, `sceneRefSchema` `{ sceneId, version }`, types, the lists of movements, clothes and colors |
| `src/catalog.ts` | optional `scene` (a `sceneRef`) on an island and on a lesson |
| `src/scene-for-lesson.ts` | `sceneForLesson(catalog, lessonId)`: the lesson's scene, else the island's, else `undefined` |
| `src/validate.ts`, `src/index.ts`, `scripts/emit-json-schema.ts` | `validateScene`, exports, JSON Schema |

## Format
```jsonc
{
  "schemaVersion": 1,
  "sceneId": "forest",                       // lowercase, digits, hyphens; up to 40
  "name": { "en": "Forest", "vi": "Khu rừng" },
  "background": "background.webp",
  "outfit": { "head": "leaf-crown", "scarf": "mustard", "backpack": "green" },
  "friends": [{                              // 0 to 6, drawn in this order
    "id": "f1", "image": "bird.webp",
    "place": { "x": 29, "bottom": 13.7, "width": 8.5 },     // % of the play area
    "phonePlace": { "x": 64, "bottom": 5, "width": 21.5 },  // left out: hidden on phones
    "turn": 0, "flip": false, "move": "hop"
  }],
  "cheer": { "kind": "petals" }              // optional "crossing": "fish.webp"
}
```
| List | Values |
|---|---|
| `head` | `none`, `leaf-crown`, `diving-mask` |
| `scarf` | `mustard`, `coral`, `teal`, `lilac`, `cream` |
| `backpack` | `blue`, `green`, `rose`, `plum`, `sand` |
| `move` | `none`, `hop`, `swim`, `crawl` |
| `cheer.kind` | `none`, `petals`, `bubbles` |

## Rules
- File names: flat, `.webp`, no folder, no `..`, no address. Friend ids unique. `x` and `bottom` from -10 to 110, `width` 2 to 40, `turn` -180 to 180.
- **Play area:** between the top bar and the bottom bar. `x` is the left edge and `width` the width, in % of its width; `bottom` is the distance from the ground, in % of its height. Measuring from the ground keeps feet on the ground on every screen.
- `cheer.crossing` names a picture in the scene, so no picture is hidden in code. It crosses six times, as the fish in the prototype.
- `sceneId` cannot be `scenes`, `art-corner` or `catalog`; the same names are refused as lesson ids, because all share the `packs/` folder.
- Old catalogs without `scene` stay valid.

## Code outline
```ts
export const HEAD_ITEMS = ['none', 'leaf-crown', 'diving-mask'] as const; // SCARF_COLORS, BACKPACK_COLORS, FRIEND_MOVES, CHEER_KINDS alike
const placeSchema = z.object({ x: percent, bottom: percent, width: z.number().min(2).max(40) });
export const sceneRefSchema = z.object({ sceneId: sceneIdSchema, version: z.number().int().min(1) });
export function sceneForLesson(catalog: Catalog, lessonId: string): SceneRef | undefined {
  const found = findLesson(catalog, lessonId);
  return found?.lesson.scene ?? found?.island.scene;
}
```

## Tests to write
| Test file | Asserts |
|---|---|
| `scene.test.ts` | the example passes; unknown movement, color or head item, 7 friends, duplicate ids, `../x.webp`, `https://…` and values out of range fail |
| `scene-for-lesson.test.ts` | lesson before island before none; unknown lesson |
| `catalog.test.ts` | with and without scenes |

## Static checks
`pnpm lint`, `pnpm format:check`, `pnpm typecheck` → exit 0.

## Report
Built 2026-12-23. 75 tests of the package pass. `sceneImages(scene)` was added: it lists every picture once, for M13-05. Reserved names sit in `src/reserved-ids.ts` and hold for lesson ids too. The JSON Schema of lessons did not get stricter or looser.
