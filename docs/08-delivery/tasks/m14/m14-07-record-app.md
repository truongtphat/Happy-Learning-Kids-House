---
category: delivery
title: "M14-07 Kids: record lessons and Art corner time"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-07
milestone: M14
feature: M14-FA
type: build
wave: 3
depends_on: [M14-04]
model: main
owns: [apps/kids/src/features/lesson-player/, apps/kids/src/features/daily-play/, apps/kids/src/features/rewards/, apps/kids/src/features/sync/, apps/kids/src/features/progress/progress-types.ts, apps/kids/src/locales/]
---

# M14-07 Kids: record lessons and Art corner time

## Goal
The app sends what M14-04 stores, also after days offline.

## Files
| File | Change |
|---|---|
| `lesson-player/lesson-clock.ts` (new) | active seconds since the last reading |
| `lesson-player/LessonRun.tsx` | `seconds` in `answered`; passed on to `completeLesson` |
| `rewards/complete-lesson.ts` | `seconds` in `completed` |
| `daily-play/play-days.ts`, `daily-play-storage.ts` | a day has optional `artSeconds`, `drawings` |
| `daily-play/use-daily-play-counter.ts` | adds to `artSeconds` too while the Art corner is open |
| `daily-play/art-activity.ts` (new) | `setArtOpen(open)`, `countDrawing(childId)` |
| `sync/run-sync.ts` | sends the new values |
| `progress/progress-types.ts` | `LessonCompletion` with optional `seconds` |
| `locales/en.json`, `vi.json` | **all** new child and parent [texts](../../m14-plan.md#new-texts), so later cards do not edit the same file |

```ts
export function createLessonClock(now: () => number, isVisible: () => boolean): { take(): number; pause(): void; resume(): void }
// take() gives whole seconds since the last take, 0 to 300, without hidden time
```

## Rules
- The clock starts with the first question and pauses while the page is hidden.
- `countDrawing` is called when a drawing's `lastWorkedOn` is not today; so each drawing counts once a day.
- `dropSentDays` keeps a day when **any** of the three values grew since it was sent, not only `seconds`.
- Entries stored before the update stay valid: missing values are 0.
- Nothing is recorded in the Studio preview or for a child without an account; the demo stays as it is.
- Opening the Art corner counts from the moment `/draw` opens, gallery included.

## Tests to write
| Test file | Asserts |
|---|---|
| `lesson-clock.test.ts` | hidden time left out; cut at 300; two readings add up |
| `LessonRun.test.tsx` | seconds sent with right and wrong answers and at the end; none in the preview |
| `play-days.test.ts` | art time also counts as play time; drawing added after sending is not lost; old entry readable |
| `run-sync.test.ts` | art day from Saturday arrives on Sunday |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0.

## Report
Done 2026-12-25.
- The clock counts only visible time, gives at most 300 seconds per answer, and passes the rest of a second on.
- Time a child spends on an own-words answer (which is never sent) is part of the next reading.
- Without an account nothing about time is written: `progress-store` takes `seconds` out for the local child.
- All texts of M14 are in both locale files, also those of the later cards, so the i18n check names them as "possibly unused" until then.
