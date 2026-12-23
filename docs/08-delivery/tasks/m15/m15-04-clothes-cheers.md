---
category: delivery
title: "M15-04 New clothes and celebrations"
status: todo
updated: 2026-12-23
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
