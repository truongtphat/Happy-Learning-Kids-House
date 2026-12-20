---
category: delivery
title: "M6-13 Kids: count daily play seconds and send them with sync"
status: in-progress
updated: 2026-12-20
related:
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
id: M6-13
milestone: M6
feature: M6-FB
type: build
wave: 4
depends_on: [M6-TA]
model: haiku
owns: [apps/kids/src/features/daily-play/, apps/kids/src/features/sync/sync-request.ts, apps/kids/src/features/sync/sync-request.test.ts, apps/kids/src/features/sync/run-sync.ts, apps/kids/src/features/sync/run-sync.test.ts, apps/kids/src/features/eye-health/index.ts, apps/kids/src/app/App.tsx]
---

# M6-13 Kids: count daily play seconds and send them with sync

## Goal
The kids app counts today's play seconds per child and `/sync` sends them as `playDay` ([spec](../../../01-product/m6-parent-area-spec.md#daily-play-time-feeds-the-dashboard-and-the-time-limit)). Offline-first: counting is local; the number rides along with the next sync.

## Files
| File | Purpose |
|---|---|
| `features/daily-play/daily-play.ts` | pure: `DailyPlay` type, `dailyPlayKey`, `readDailyPlay`, `addDailySeconds` |
| `features/daily-play/daily-play-storage.ts` | `loadDailyPlay(childId, now?)`, `saveDailyPlay(childId, value)` over `localStorage` |
| `features/daily-play/use-daily-play-counter.ts` | hook: every `TICK_SECONDS` while the page is visible, adds the seconds to the active child |
| `features/daily-play/index.ts` | exports `useDailyPlayCounter`, `loadDailyPlay` |
| `features/eye-health/index.ts` | also `export { TICK_SECONDS, today } from './play-time';` |
| `features/sync/sync-request.ts` | `buildSyncRequest` gets an optional 4th parameter `playDay` |
| `features/sync/run-sync.ts` | passes today's seconds as `playDay` |
| `app/App.tsx` | calls `useDailyPlayCounter()` |

## Steps
1. `daily-play.ts` (no React, no storage):
   ```ts
   export type DailyPlay = { date: string; seconds: number };
   const MAX_SECONDS = 86_400;
   export const dailyPlayKey = (childId: string) => `dreamylearn.dailyPlay.${childId}`;
   export function readDailyPlay(raw: string | null, todayDate: string): DailyPlay
   // bad JSON, missing value or another date -> { date: todayDate, seconds: 0 }; seconds is clamped to 0..86400 (non-numbers -> 0)
   export function addDailySeconds(value: DailyPlay, seconds: number): DailyPlay
   // returns a new object, seconds capped at 86400
   ```
2. `daily-play-storage.ts`: `loadDailyPlay` reads `localStorage.getItem(dailyPlayKey(childId))` inside try/catch (storage may be unavailable: then treat as `null`) and calls `readDailyPlay(raw, today(now))`; `saveDailyPlay` writes JSON inside try/catch and ignores failure. Import `today` from `../eye-health/play-time` (the day string is UTC, like the break counter).
3. `use-daily-play-counter.ts`: `useEffect` with `setInterval(…, TICK_SECONDS * 1000)`; on each tick skip when `document.visibilityState !== 'visible'` or a previous tick is still running (a `busy` ref); otherwise `const childId = await getActiveChildId()` (from `../progress/active-child`), `saveDailyPlay(childId, addDailySeconds(loadDailyPlay(childId), TICK_SECONDS))`. Clear the interval on unmount. Import `TICK_SECONDS` from `../eye-health/play-time`.
4. `sync-request.ts`: `buildSyncRequest(childId, since, events, playDay?: SyncRequest['playDay'])` returns `{ childId, since, events: …, ...(playDay ? { playDay } : {}) }` (the key is absent when there is no play day).
5. `run-sync.ts`: where `buildSyncRequest(childId, since, batch)` is called, add the 4th argument from a new helper `todaysPlayDay(childId, deps.now())` that returns `undefined` when `loadDailyPlay(childId, now).seconds === 0`, else `{ date, seconds }`. Import `loadDailyPlay` from `../daily-play`. Sending it with every batch is fine: the server keeps the maximum.
6. `App.tsx`: call `useDailyPlayCounter();` at the top of `App` (import from `../features/daily-play`).

## Tests to write (don't run; gate M6-TB runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `daily-play/daily-play.test.ts` | `readsZeroForNullBadJsonAndOtherDays` | three inputs give `{ date: today, seconds: 0 }` |
| | `keepsTodaysSeconds` | stored `{date: today, seconds: 120}` reads back as 120 |
| | `clampsToADay` | `addDailySeconds({…, seconds: 86395}, 10)` is 86400; a stored 999999 reads as 86400 |
| `daily-play/daily-play-storage.test.ts` | `savesAndLoadsPerChild` | two child ids keep separate values (jsdom `localStorage`) |
| `daily-play/use-daily-play-counter.test.tsx` | `addsTickSecondsWhileVisible` | with fake timers, after one tick the stored value is `TICK_SECONDS`; mock `../progress/active-child` to return `'child-1'` |
| `sync/sync-request.test.ts` | `includesPlayDayWhenGiven` and `omitsPlayDayWhenAbsent` | the key is present / absent |
| `sync/run-sync.test.ts` | `sendsTodaysPlayDay` | copy the setup of an existing test in the file; set the stored daily play for the active child to 90 seconds; the POST body has `playDay: { date: <today UTC>, seconds: 90 }` |

## Static checks (run these, all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
The time limit (M6-16), rewards storage (M6-02), any UI, per-device merging beyond what the server does.

## Report (filled in by the sub-agent)
- **Summary:** Kids app counts today's play seconds per child in localStorage while the page is visible (every `TICK_SECONDS`), and `/sync` sends them as `playDay` (only when non-zero). Tests written, not run.
- **Files changed:** `apps/kids/src/features/daily-play/{daily-play.ts, daily-play-storage.ts, use-daily-play-counter.ts, index.ts}` (new), plus the matching `*.test.ts(x)` files; `features/eye-health/index.ts`; `features/sync/{sync-request.ts, run-sync.ts, sync-request.test.ts, run-sync.test.ts}`; `app/App.tsx`.
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0; `pnpm lint` exit 0 (one pre-existing warning in `features/activities/shared/ItemPicture.tsx`, not in scope); `pnpm format:check` exit 0.
- **Deviations from the card:** `run-sync.ts` import order was fixed by `eslint --fix` (simple-import-sort). The `sendsTodaysPlayDay` test imports `saveDailyPlay` statically at the top of the file.
- **Notes for the next agent:** M6-02 also edits `run-sync.ts` (per status.md sequence). `todaysPlayDay` is a private helper there.
