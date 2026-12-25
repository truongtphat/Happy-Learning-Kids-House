---
category: delivery
title: "M15-10 Studio: scene of an island or lesson, Nunu's pose"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-10
milestone: M15
feature: M15-FC
type: build
wave: 4
depends_on: [M15-05, M15-06]
model: main
owns: [apps/admin/src/features/scenes/use/, apps/admin/src/features/lessons/, apps/admin/src/features/editor/, apps/admin/src/features/preview/, packages/lesson-schema/src/activities/, apps/kids/src/features/lesson-player/nunu-acting.ts]
---

# M15-10 Studio: scene of an island or lesson, Nunu's pose

## Goal
Decide where a scene is shown, and how Nunu thinks in a single activity.

## Files
| File | Purpose |
|---|---|
| `scenes/use/IslandScenes.tsx` | on the scenes page: five islands, each with its scene |
| `scenes/use/LessonScene.tsx` | on the lesson page: "Same as the island", or another |
| `scenes/use/ScenePicker.tsx` | shared list with pictures |
| `lesson-schema/src/activities/common.ts` | optional `thinkingPose` |
| `editor/CommonActivityFields.tsx` | "Nunu while thinking" |
| `lesson-player/nunu-acting.ts` | the activity's pose before the usual one |
| `preview/LivePreview.tsx` | sends the lesson's scene along |

## Rules
- Only published scenes can be chosen. "No scene" for a lesson is not offered: a lesson has its own scene or the island's. An island may have none.
- The choice works at once, without publishing the lesson. The page says so: "Children see it the next time they are online."
- `thinkingPose` is part of the lesson, so it goes through draft and review as usual. Values: `think`, `listen`, `look`, `count`, `carry`, `arrange`, `point`. Lessons without it stay as they are.
- Islands that are not open yet can get a scene in advance.

## Tests to write
| Test file | Asserts |
|---|---|
| `IslandScenes.test.tsx`, `LessonScene.test.tsx` | choose, clear, failure keeps the old choice on the screen |
| `lesson-pack.test.ts` | with and without the pose; unknown pose fails |
| `nunu-acting.test.ts` | the activity's pose wins; without its picture it falls back |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0. `pnpm --filter @dreamylearn/content validate` → no error.

## Report
Done 2026-12-25. Tests pass: 364 Studio, 779 kids, 327 lesson format; 83 lessons still valid; kids app 139.19 of 150 KB. Looked at with the real API: scene chosen for a lesson, live preview in that scene.
- The pose is in `activities/base.ts` (there is no `common.ts`).
- **Scenes are only for admins in the API,** so authors and reviewers see the live preview without a scene.
- The preview shows the newest edits of a scene, also before they are published.
- `scene-content.ts` reads scenes from the API: it writes `null` for a left-out value, which the format refuses. **The editor (M15-08) must use it too.**
- Until their pictures are drawn, `listen`, `look`, `count`, `carry` and `arrange` look like `think`.
- **New texts to read:** "Choose a scene", "Scenes of the islands" and the seven poses (`scenes.pose`).
