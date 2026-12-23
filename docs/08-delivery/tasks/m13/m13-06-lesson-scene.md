---
category: delivery
title: "M13-06 The scene on the lesson screen"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m13-plan.md
  - 08-delivery/roadmap-tasks.md
id: M13-06
milestone: M13
feature: M13-FB
type: build
wave: 4
depends_on: [M13-04, M13-05]
model: main
owns: [apps/kids/src/features/scene/, apps/kids/src/features/lesson-player/, apps/kids/src/index.css]
---

# M13-06 The scene on the lesson screen

## Goal
The lesson screen shows its scene, still while the child thinks and lively after a right answer.

## Files
| File | Purpose |
|---|---|
| `features/scene/SceneBackdrop.tsx`, `SceneFriends.tsx`, `SceneCheer.tsx`, `use-lesson-scene.ts` | background, friends, petals or bubbles, loading |
| `lesson-player/LessonFrame.tsx` | with a scene: question, objects and answers on one plain card; Nunu stands on the ground |
| `lesson-player/LessonRun.tsx`, `load-lesson.ts` | pass the scene and the "just answered right" moment |
| `index.css` | the movements |

## Layout (as in the prototype)
- **Wide:** Nunu left on the ground, card right. **Phone:** card on top, Nunu and up to two friends below it.
- The plain screen without a scene does not change at all.
- **The card has priority.** When a lesson needs the height (long texts, sideways phones), Nunu gets smaller and friends disappear; answers are never cut off or scrolled because of the scene.
- **Start values from the prototype**, in % of the screen width (w) or play-area height (h):

| | Wide (from 1024 px) | Phone and upright tablet |
|---|---|---|
| Card | left 39 w, right 7 w, middle of the height, at most 820 px wide, corners 30 px, padding 2.2 w (14–28 px) | 14 px from both sides, at the top |
| Nunu | left 9 w, feet 7 h above the bar, height the smaller of 87 h and 33 w | left 16 px, feet 4 h, height at most 200 px |
| Background | fills everything above the bottom bar, lower edge fixed, sides cropped | same |
| Order, back to front | background, cheer, Nunu and friends, card, bars | same |

- With a scene, Nunu gets a soft shadow on the ground (ellipse, ink color, 16 %).
- Top bar and progress steps get a plain background so they stay readable.

## Movement
- Only after a right answer, 4 s, then still. Next works at once and ends it. Wrong answer: only the pose changes.
- **Timing from the prototype, confirmed by the user:**

| Part | Movement | Time |
|---|---|---|
| Nunu | jump: up 15 % of its height, squash and stretch, tilt -3° | 0.8 s, 4 times |
| Friend `hop` | two hops to the side, then a flight up to 190 % of its height and back | 4 s |
| Friend `swim` | a loop of up to 90 % of its width, tilting ±12° | 4 s |
| Friend `crawl` | 330 % of its width to the side and back | 4 s |
| `petals` | 22, falling and turning, in `#e6b3b8 #8fb381 #f4e3bd #c7b7dc` | 3 s, starts spread over 1 s |
| `bubbles` | 18, rising 78 % of the height | 2.6 s, starts spread over 1.2 s |
| `crossing` | 6 copies, 6–9 w wide, in two rows at the top and in the lower third | 3.2 s, 0.14 s apart |

  The keyframes are in the prototype under the same names (`jump`, `hopfar`, `swim`, `crawl`, `fall`, `up`, `cross`). Petals and bubbles are placed by a fixed formula, not at random, so screenshots repeat. Everything is removed after 4.4 s.
- Friends and cheer are behind Nunu and the card. Position, rotation, opacity only; ≤ 30 moving parts.
- `prefers-reduced-motion`: no movement and no petals or bubbles; the pose still changes.
- Friends and scenery are hidden from screen readers and cannot be tapped.
- The first question is shown without waiting for the scene. The space is kept, so nothing jumps when it arrives.

## Code outline
```tsx
<LessonFrame scene={scene} celebrating={celebrating} … />        // scene undefined → today's markup
export function useLessonScene(lessonId: string): Scene | undefined   // starts with the lesson, never blocks it
export function useCelebration(isCorrect: boolean, activityId: string): boolean   // true for 4.4 s, false at once on Next
```
`LessonRun` keeps `NUNU_REACTIONS`; M13-07 replaces it. The preview in the Studio shows no scene until M15.

**User check before M13-07:** both scenes at phone and computer size. Is it still lively without swaying plants?

## Tests to write
| Test file | Asserts |
|---|---|
| `features/scene/scene.test.tsx` | friends placed from data; without `phonePlace` hidden on phones; cheer only after a right answer, gone after Next; decoration has no accessible name |
| `LessonFrame.test.tsx`, `LessonPlayerScreen.test.tsx` | no scene → markup of today; scene fails to load → lesson plays; demo and preview work |

## Static checks
As M13-03, plus `pnpm --filter kids build` and `size` → ≤ 150 KB. `ux-review` skill at 375, 820, 1366 px and a phone held sideways.

## Report
Built 2026-12-23. First-screen code 136.35 KB (+0.36 KB).

- **Layout:** `use-scene-layout.ts` measures the lesson before the first paint: the card takes the height it needs, Nunu gets the rest, and a friend the card would cover is hidden.
- **Changed from the start values:** Nunu may be 340 px high on an upright tablet (200 px looked tiny beside the friends). On a phone held sideways Nunu is smaller and the card wider.
- The shadow stays on the ground while Nunu jumps.
- **Known limit, not new:** long activities scroll on a phone held sideways. In a sample of 68 activities the plain screen scrolled in 33 and the scene in 27.
- The user check "lively enough without swaying plants?" moves to the demos of M13-10, because the user asked not to be stopped for small points.
