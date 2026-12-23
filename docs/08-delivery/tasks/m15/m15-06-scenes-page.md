---
category: delivery
title: "M15-06 Studio: scenes page"
status: todo
updated: 2026-12-23
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-06
milestone: M15
feature: M15-FC
type: build
wave: 3
depends_on: [M15-02]
model: main
owns: [apps/admin/src/features/scenes/list/, apps/admin/src/features/scenes/scenes-api.ts, apps/admin/src/app/, apps/admin/src/locales/, apps/admin/src/shared/api/error-codes.ts, packages/ui/src/components/Icon/]
---

# M15-06 Studio: scenes page

## Goal
See all scenes, make a new one, copy, archive.

## Files
| File | Purpose |
|---|---|
| `scenes/scenes-api.ts` | all calls, with `withSession` |
| `scenes/list/ScenesScreen.tsx`, `SceneCard.tsx`, `NewSceneDialog.tsx`, `scene-state.ts` | page |
| `app/routes.tsx`, `AppLayout.tsx` | `/scenes`, `/scenes/:sceneId` (lazy), menu entry for admins |
| `locales/en.json`, `vi.json` | **all** [texts](../../m15-plan.md#texts) of M15 |
| `packages/ui` tool icon | `scene` |

## Rules
- A card shows the background picture (through `MediaPicture`), name, state and where it is used. No live preview in the list.
- "New scene": name in both languages, then blank, a template or any scene to copy. Templates are the six theme scenes, shown first; forest and underwater at the start.
- After making one, the editor opens.
- Archived scenes are behind a filter button. Archiving asks once; a scene in use explains where.
- Empty, loading and error states as on the lesson list.

## Tests to write
| Test file | Asserts |
|---|---|
| `ScenesScreen.test.tsx` | states, filter, copy, archive in use, error |
| `AppLayout.test.tsx` | menu entry only for admins |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0. `i18n-check` skill.

## Report
