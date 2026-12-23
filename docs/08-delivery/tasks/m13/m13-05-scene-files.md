---
category: delivery
title: "M13-05 Scene files: build, load, keep offline"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m13-plan.md
  - 08-delivery/roadmap-tasks.md
id: M13-05
milestone: M13
feature: M13-FA
type: build
wave: 3
depends_on: [M13-03]
model: main
owns: [content/, apps/kids/src/features/packs/, apps/kids/src/features/island/prefetch-next.ts]
---

# M13-05 Scene files: build, load, keep offline

## Goal
Two scenes travel to the device like lessons do, and work offline.

## Files
| File | Purpose |
|---|---|
| `content/scenes/forest/`, `content/scenes/sea/` | `scene.json` and its pictures; for now the prototype's `SCENERY` drawings saved as 1600 × 900 WebP without the parts that sway or rise |
| `content/catalog.json` | `scene` on Language (`forest`, 1) and Math (`sea`, 1) |
| `content/src/build-packs.ts`, `scripts/validate-seed.ts` | write `packs/scenes/{sceneId}/v{n}/` with a list of files; check scenes too |
| `features/packs/load-scene.ts`, `pack-urls.ts` | `loadScene(ref)`, cache-first, checked with `validateScene` |
| `features/island/prefetch-next.ts` | fetch the scene with the next lessons, once |

## The two scenes (measured in the prototype)
| Scene | Outfit | Cheer |
|---|---|---|
| `forest` | `leaf-crown`, scarf `mustard`, backpack `green` | `petals` |
| `sea` | `diving-mask`, scarf `coral`, backpack `blue` | `bubbles`, crossing `fish.webp` |

| Friend | Move | Wide: x, bottom, width | Phone: x, bottom, width | Else |
|---|---|---|---|---|
| forest: bird | `hop` | 29, 13.7, 8.5 | 64, 5, 21.5 | |
| forest: ladybug | `crawl` | 3, 3.9, 4.4 | 47, 3, 10.8 | turn 62° |
| sea: fish | `swim` | 27, 58.2, 10 | 60, 11, 27.7 | |
| sea: small fish | `swim` | 3, 60.6, 5.5 | hidden | flipped |

Names: Forest / Khu rừng, Underwater / Dưới biển. They are shown only in the Studio later.

**Addresses:** `packs/scenes/{sceneId}/v{n}/scene.json`, `files.json` (`{ files: [{ path, bytes }] }`) and the pictures. Versions never change after they are built, so everything is cache-first.

```ts
export function sceneFileUrl(ref: SceneRef, file: string): string
export async function loadScene(ref: SceneRef): Promise<Scene | undefined>   // logs nothing, never throws
```

## Rules
- Building fails when a scene in the catalog has no folder, a picture is missing or unused, or the pictures are over 200 KB together.
- `scenes` can never be a lesson id: refuse it in the build.
- `loadScene` never throws to the lesson: a problem gives `undefined`.
- Scene fetching obeys the same data-saver rule as lessons.

## Tests to write
| Test file | Asserts |
|---|---|
| `build-packs.test.ts` | scene files written; missing folder, missing, unused and too large pictures refused |
| `load-scene.test.ts` | from the cache offline; broken file and 404 → `undefined` |
| `prefetch-next.test.ts` | one scene for two lessons is fetched once; none with data saver |

## Static checks
As M13-03, plus `pnpm --filter @dreamylearn/content validate` → no error.

## Report
Built 2026-12-23. Content 393 and kids 539 tests pass; forest 60 KB, sea 30 KB.

- Trees and seaweed are in the still background; only the rising bubbles were left out, because without its trees the forest would be empty.
- A catalog that names two versions of one scene is refused: one folder holds one version.
- **Added:** a service worker rule that answers pictures under `/packs/` from the cache the app fills. Before, saved lesson pictures were not looked up there, so scenes would not have shown offline.
