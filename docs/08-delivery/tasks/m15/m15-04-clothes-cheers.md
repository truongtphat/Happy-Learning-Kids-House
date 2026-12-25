---
category: delivery
title: "M15-04 New clothes and celebrations"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-04
milestone: M15
feature: M15-FB
type: build
wave: 3
depends_on: [M15-02, M15-03]
model: main
owns: [packages/lesson-schema/, api/src/DreamyLearn.Api/Features/Scenes/, apps/kids/src/shared/ui/nunu-outfit/, apps/kids/src/features/scene/]
---

# M15-04 New clothes and celebrations

## Goal
The [new choices](../../m15-plan.md#new-choices) exist before the editor offers them.

## Files
| File | Change |
|---|---|
| `lesson-schema/src/scene.ts` | six head items, `stars` and `leaves` |
| `Features/Scenes/SceneContentRules.cs` | the same lists |
| `nunu-outfit/HeadItem.tsx` | one small SVG part per item |
| `features/scene/SceneCheer.tsx` | stars and leaves |

## Rules
- Drawn around the middle of the eyes with an eye distance of 104 px, like the crown and mask. Never covers eyes or mouth; the visor and glasses are see-through.
- The bird on Nunu's head stays visible, or sits on the hat. Each item is looked at with the bird.
- Muted colors with a soft outline. Original shapes, no logos on the visor or hat.
- `leaves`: as petals, in `#86aa76 #c9a874 #d9b28a`, 22 parts. `stars`: 18 small stars that appear and fade in place, no flashing: each at most once.
- Older apps do not know new values: `loadScene` then gives no scene and the plain screen is shown. Noted in the format doc.

## Tests to write
| Test file | Asserts |
|---|---|
| `scene.test.ts`, `SceneContentRulesTests.cs` | new values pass, unknown ones fail |
| `HeadItem.test.tsx` | every item in the list has a drawing |
| `scene.test.tsx` | at most 30 moving parts for every celebration with 6 friends and a crossing picture; more are left out |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0. By eye: a sheet of every pose × every item, shown to the user.

## Report
Done 2026-12-25. 778 kids tests, 326 schema tests and the shared examples in the API pass. First screen 139 of 150 KB (Nunu's clothes load later). Looked at by eye: every pose with every item, both celebrations in the forest.
- One file per item in `nunu-outfit/head-items/`; `HeadItem.tsx` only places them. The list in the schema and the drawings are tied by type: a new item without a drawing does not compile.
- The bird leaves about 30 px above the brows. So straw hat and explorer hat are flat and the bird stands on them, and the party hat is small and at the side.
- **New in `nunu.ts`:** `headShift` for turned heads (point, clap, think). Hats sit on the middle of the head, not of the eyes. The leaf crown stays where the user approved it. New poses (M13-01) need this value when the head is turned.
- The astronaut visor is a clear helmet: a smaller one crossed the mouth when Nunu points.
- At most 30 moving parts, friends included; falling parts, bubbles and stars are left out first. So petals become fewer in a scene with a crossing picture or many friends.
- Not looked at: the ten poses that are not drawn yet.
