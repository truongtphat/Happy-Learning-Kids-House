---
category: delivery
title: "M13-07 The right pose at the right moment"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m13-plan.md
  - 08-delivery/roadmap-tasks.md
id: M13-07
milestone: M13
feature: M13-FB
type: build
wave: 5
depends_on: [M13-06]
model: main
owns: [apps/kids/src/features/lesson-player/, apps/kids/src/shared/ui/nunu.ts]
---

# M13-07 The right pose at the right moment

## Goal
Nunu acts to fit the activity and does not repeat itself ([plan](../../m13-plan.md#nunus-poses)).

## Files
| File | Purpose |
|---|---|
| `lesson-player/nunu-acting.ts` | pure: `poseFor({ activityType, result, hintShown, rightCount, wrongCount })` |
| `shared/ui/nunu.ts` | the ten new pose names, `available: false` until their picture is in, and what each falls back to |
| `lesson-player/LessonRun.tsx` | uses it instead of `NUNU_REACTIONS`; fetches ahead only the poses this lesson can show next |

## Code outline
```ts
const THINKING: Record<ActivityType, NunuPose> = {
  'listen-and-pick': 'listen', 'tap-choice': 'look', 'count-objects': 'count', 'drag-match': 'carry', sequence: 'arrange',
};
const RIGHT = ['clap', 'jump', 'dance', 'proud'] as const;
const WRONG = ['thumb', 'heart'] as const;
const takeTurns = (poses: readonly NunuPose[], turn: number) => { /* skip unavailable, then poses[turn % length] */ };
```
`rightCount` is the number of right answers before this one in the lesson, plus the lesson's place in its level. `wrongCount` counts tries on the current activity. The hint appears from the second wrong try (`showHint`).

## Rules
| Moment | Pose, in turn | Falls back to |
|---|---|---|
| Thinking | `listen`, `look`, `count`, `carry` or `arrange`, by activity type | `think` |
| Right | `clap`, `jump`, `dance`, `proud` | `clap` |
| Wrong | `thumb`, `heart` | `thumb` |
| Wrong, hint shown | `idea` | `thumb` |

- The order is fixed, not random, so tests and screenshots repeat. The start shifts per lesson, so lessons do not all begin with `clap`.
- Skip poses without a picture before taking turns.
- A new activity type without an entry uses `think`.
- Labels stay "Nunu", "Nunu is happy" and "Nunu is cheering you on" as today: a screen reader hears what matters, not the pose.
- Every pose keeps the feet at the same height and Nunu at the same size.

## Tests to write
| Test file | Asserts |
|---|---|
| `nunu-acting.test.ts` | each activity type; four right answers give four poses; never the same twice in a row; hint → `idea`; missing pictures fall back |
| `LessonPlayerScreen.test.tsx` | label unchanged; pose changes with the activity |

## Static checks
As M13-06.

## Report
Built 2026-12-23. A pose counts as available once it has an entry in `POSES` (`shared/ui/nunu.ts`), instead of a separate `available` mark, so the two can never disagree. Until the art arrives lessons show think, clap and thumb, now dressed.
