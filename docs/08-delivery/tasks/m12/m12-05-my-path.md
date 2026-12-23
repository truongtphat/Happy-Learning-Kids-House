---
category: delivery
title: "M12-05 Kids: My path on the map, its screen and lessons"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m12-plan.md
  - 08-delivery/roadmap-tasks.md
  - 02-brand/ux-ui-guidelines.md
id: M12-05
milestone: M12
feature: M12-FB
type: build
wave: 6
depends_on: [M12-03, M12-04]
model: main
owns: [apps/kids/src/features/my-path/, apps/kids/src/features/world-map/, apps/kids/src/features/lesson-player/, apps/kids/src/features/sync/, apps/kids/src/features/progress/clear-account-data.ts, apps/kids/src/app/routes.tsx]
---

# M12-05 Kids: My path on the map, its screen and lessons

## Goal
The child finds the lessons their adult chose at the little boat on the map, and plays them in order, also offline.

## Files
| File | Change |
|---|---|
| `features/my-path/path-store.ts` (new) | Setting `path:<childId>`; tells open screens when it changes |
| `features/my-path/path-lessons.ts` (new, pure) | Ids → lessons in the catalog, unknown ones skipped; next lesson; stars |
| `features/my-path/MyPathScreen.tsx` (new), `app/routes.tsx` | Lazy route `/path`, drawn with `PathScreen` and the world-map picture |
| `world-map/WorldMap.tsx`, `island-places.ts` | Marker on the sailboat: left 8, top 74, width 17, height 15 (percent), at least 56 px |
| `world-map/WorldMapScreen.tsx`, `current-island.ts` | An unfinished path comes first in the bottom bar, and Nunu waits at the boat |
| `lesson-player/` | `/lesson/:id?from=path`: Back and lesson end lead to `/path`; Next follows the path |
| `sync/run-sync.ts`, `clear-account-data.ts` | Save and clear the path |

## Rules
- Access pass and daily limit are checked on `/path` as on an island.
- No path, or none of its lessons in the catalog: no marker, and `/path` goes to the map. A lesson in progress can always be finished, even when the path was just taken away.
- When every lesson is finished: a kind line, no Next, and the map offers islands again. Every stone can still be played.
- Next in a path never leaves the path.
- The next two lessons are downloaded ahead, each in the language it teaches.
- `/lesson/:id` without `from=path` behaves exactly as today.

## Tests to write
| Test file | Asserts |
|---|---|
| `path-lessons.test.ts` | order kept; unknown skipped; next; all finished |
| `path-store.test.ts` | per child; `null` removes; damaged entry means no path |
| `MyPathScreen.test.tsx` | stones, finished line, redirect without a path, EN and VI |
| `WorldMapScreen.test.tsx` | marker only with a path; path first; islands after finishing |
| `LessonPlayerScreen.test.tsx`, `CompletionView.test.tsx` | back and next with and without `from=path` |

## Static checks
As M12-04, plus `pnpm --filter kids build` and `size` → ≤ 150 KB. Check by eye with the `ux-review` skill at 375, 820 and 1366 px and on a phone held sideways.

## Out of scope
New art, stickers for paths, downloading a whole path.

## Report

Done 2026-12-23. Initial JS 135.75 KB of 150 KB. Checked by eye at 375, 820 and 1366 px and on a phone held sideways, EN and VI.

- The label at the boat has no star count and stays on one line: with it, the Vietnamese name covered the whole boat and ran into Language on a phone held sideways. The button's spoken name and the path screen have the stars.
- The finished line stands where "Next" was.
- `openForChild` of the end-to-end tests can give a path.
