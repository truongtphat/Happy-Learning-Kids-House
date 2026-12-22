---
category: delivery
title: "M9-02 World map with islands to tap"
status: done
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M9-02
milestone: M9
feature: M9-FA
type: build
wave: 2
depends_on: [M9-01]
model: main
owns: [apps/kids/src/features/world-map/, apps/kids/src/features/next-lesson/, packages/ui/src/components/IslandCard/, packages/ui/src/index.ts]
---

# M9-02 World map with islands to tap

## Goal
A child taps the island itself. The list under the map disappears.

## Files
| File | Change |
|---|---|
| `WorldMapScreen.tsx` | Map fills the space between the top and the bottom bar. Top: Back, and Stickers with the star count |
| `island-places.ts` (new) | Position and size of each island as a percentage of the picture, and where Nunu stands. Start from `PLACES` in the prototype's `kids.js` |
| `IslandMarker.tsx` (new) | One real button per island: name and stars on a plain label. Coming-soon islands show a sprout and open a friendly bubble (`map.soonMessage`) |
| `next-lesson/NextLessonBar.tsx` (new) | Bottom bar "Next · Math / Count to 5" with one large Play button. Used by M9-03 too |
| `next-lesson/choose-next-lesson.ts` | Moved from `lesson-player/completion/` with its test, because the map now needs it as well. No change in behavior |
| `IslandCard` | Removed from `packages/ui` with its test: nothing uses it any more |

## Rules
- **Current island** = the one with the most recently finished lesson (`completedAt`), else the first live island. Nunu stands there and the bar offers its next lesson.
- When the picture is wider than the window, the child swipes sideways; the map opens centered on the current island. Nothing else on the page scrolls sideways.
- **Touch areas must not overlap.** In the prototype the boxes of Language and Math do (about 7% of the map's width). Shrink them; keep ≥ 12 px between all areas at every tested size.
- Keyboard: Tab goes through the islands in catalog order and scrolls the focused one into view. The accessible name stays "Math, 3 stars".
- Swiping uses the browser's own scrolling, no library. A swipe never opens an island.
- `useAccessGuard` and `useTimeUpRedirect` stay as they are.

## Tests to write
| Test file | Asserts |
|---|---|
| `WorldMapScreen.test.tsx` | existing cases, plus: coming-soon bubble opens and closes; bar opens the right lesson; error keeps "Try again" |
| `island-places.test.ts` | every island of the catalog has a place; no two areas overlap |
| `current-island.test.ts` | last finished, nothing finished, last island no longer live |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
Done 2026-12-22. Children tap the islands; the list is gone.

- **Checked in the browser** in EN and VI at 375×667, 390×844, 820×1180, 1180×820 and 1366×768: touch areas ≥ 56 px and ≥ 12 px apart, by keyboard every island is scrolled into view, the page itself never scrolls. After that check only the Science area was made 1% narrower (it was 2 px wider than a 390 px phone).
- **Tests:** unit 374, UI 34, e2e journeys, access and axe 87. Kids JS 132.3 kB. First visit on simulated 3G 2.4 s, repeat visit 0.2 s.
- **Added:** `WorldMap.tsx`, `current-island.ts`. Outside `owns`: the import in `use-next-lesson.ts`, the `IslandId` type now comes from `lesson-schema` (`art.ts`), and an empty `scrollTo` in `vitest.setup.ts` (jsdom has none).
- **Known limit:** on a phone held sideways (667×375, not in the list above) Back covers the tip of the Language tree; the rest of the island can be tapped.
- **For M9-TA:** Language → Play in the e2e tests can now also hit Play on the map; wait for the island first. The size and gap checks above were a temporary script and belong in `world.spec.ts`.
