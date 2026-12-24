---
category: delivery
title: "M21-02 Generated list for the API, and older apps"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m21-plan.md
  - 08-delivery/roadmap-tasks.md
id: M21-02
milestone: M21
feature: M21-FA
type: build
wave: 3
depends_on: [M21-01]
model: main
owns: [packages/lesson-schema/, api/, apps/kids/src/]
---

# M21-02 Generated list for the API, and older apps

## Goal
The API knows the formats without a list of its own, and an app that is too old says so kindly.

## Files
| File | Change |
|---|---|
| `lesson-schema/scripts/write-activity-types.ts` | writes `api/src/DreamyLearn.Api/Features/Lessons/activity-types.json`: type and spoken fields |
| `Features/Lessons/ActivityTypes.cs` | reads it as an embedded file |
| `DraftingRequests.cs`, `MetricRules.cs`, `TtsPlanner.cs` | use it; their own lists go |
| Kids `packs/unknown-formats.ts` | pure: which `type`s of a lesson file this app does not know |
| Kids `lesson-player/NewerAppNeeded.tsx` | the screen |

The file lies in `api/`, because the Docker build sees only that folder (as found in M18).

## Rules
- Only an unknown `type` leads to the new screen. Any other fault is a load error as today.
- The screen: Nunu, one sentence, "Update" (looks for the new app and starts it) and the way back to the map. Offline: only the way back.
- Nothing is recorded, and the lesson is not marked as finished. It must not block the path: "next lesson" on the island and in the path skips it for now.
- Studio, content tools and API still refuse unknown types.

## Tests to write
| Test | Asserts |
|---|---|
| `activity-types.test.ts` | the written file is up to date; fails with the command to run |
| `ActivityTypesTests.cs` | drafting, totals and speech accept exactly the listed types |
| `unknown-formats.test.ts` | new type, broken file, no `activities` |
| `e2e/older-app.spec.ts` | a lesson with type `future-format`: screen, back to the map, other lessons play |

## Checks
`dotnet build` and `dotnet test` · `pnpm test` · `pnpm --filter kids size` · no change in `packages/api-client`. `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Technical docs
[Lesson journey](../../../04-architecture/lesson-journey.md) step 6, [troubleshooting](../../../07-engineering/troubleshooting.md).

## Report
Done 2026-12-24. The API's own three lists are gone. A lesson with an unknown format is remembered in memory only, so after an update it counts again; "next" goes past it on the island, in the path and at the end of a lesson. If only such lessons are left in a path, the first one is offered and says why. The same "Update" button now also helps when files of a running app are gone: it waits until the new app is installed (at most 15 s) before it starts anew. A lesson must be released after the app that knows its formats ([troubleshooting](../../../07-engineering/troubleshooting.md)). 540 API tests pass; the browser test runs on phone, iPad and computer.
