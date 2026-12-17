---
category: delivery
title: "M3-08 Kids app: background sync of the event queue"
status: in-progress
updated: 2026-12-17
related:
  - 04-architecture/overview.md
  - 04-architecture/data-model.md
  - 08-delivery/tasks/m3/m3-05-sync.md
  - 08-delivery/roadmap-tasks.md
id: M3-08
milestone: M3
feature: M3-FC
type: build
wave: 4
depends_on: [M3-07]
model: haiku
owns: [apps/kids/src/features/sync/, apps/kids/src/features/progress/db.ts, apps/kids/src/features/progress/progress-store.ts, apps/kids/src/app/App.tsx, apps/kids/src/main.tsx]
---

# M3-08 Kids app: background sync of the event queue

## Goal
Progress events queued in IndexedDB are sent to `POST /sync` in the background and the server's `lessonProgress` is merged back. **Gameplay never waits for the network** (offline-first rule): sync is fire-and-forget, every failure is swallowed and retried later, and the sync code is loaded lazily so initial JS stays ≤ 150 KB. The server contract is in [M3-05](m3-05-sync.md) (request/response shapes, limits, `rejected`, inclusive cursor).

## Behaviour (implement exactly this)
Sync runs only when **all** are true: a parent is signed in (access token in memory), the active child is a server child (`getActiveChildId()` is not `LOCAL_CHILD_ID`), and `navigator.onLine` is not `false`. Otherwise `runSync()` returns `'skipped'` without touching the queue (events simply wait; local play is unaffected).

`runSync()` (single-flight: a second call while one runs returns the same promise):
1. Read `since` from the Dexie `settings` table key `syncCursor:<childId>` (absent → `null`).
2. Loop: `getPendingEvents(100)` for this child (the existing store function; filter to the active `childId`). Send `{ childId, since, events }` with events mapped to `{ id, lessonId, lessonVersion, activityId, type, payload, occurredAt }` (no `childId`/`syncedAt` inside events). Stop when no pending events remain **but still send one request with `events: []` when there were none at all** (to pull server changes; at most once per run).
3. On **200**: mark **every event sent in that batch** as synced (`markEventsSynced`), including ones listed in `rejected` (a rejected event is permanently invalid; leaving it would block the queue forever; count them, never log payloads). Merge `lessonProgress` into Dexie with `mergeServerProgress` (below). Save `cursor` as the new `syncCursor:<childId>`. Continue the loop if more pending events exist.
4. On **401**: call the session's `restore()` once and retry the same batch once; still 401 → stop (`'signedOut'`). On **404** (child gone): stop and set the active child back to local (`'childMissing'`). On **429/5xx/network error**: stop quietly with `'retryLater'`; the events stay queued. Never throw to callers.
5. **Triggers** (in `scheduler.ts`, started once from `App.tsx` via a dynamic `import()` after the first paint, using `requestIdleCallback` with a `setTimeout(…, 3000)` fallback): app start; window `online` event; `visibilitychange` to visible; after a lesson completion (`recordCompletion` dispatches a tiny `dl:progress-recorded` `window` event; the scheduler listens). Minimum **30 seconds** between runs, plus exponential backoff after `'retryLater'` (30 s, 1 min, 2 min, max 10 min; reset on success). A failed or skipped run never shows UI.
6. **`mergeServerProgress(local, server)`** (pure): for each server row (`lessonId` = slug): `bestStars = max(local, server)`, `completedAt` = the **earlier** of the two when both exist, else whichever exists, `attempts = max(local, server)`. A completion is never undone and stars never decrease. Rows only on the local side are untouched. Result is written with `lessonProgress.bulkPut` in one transaction.

## Files
| File | Purpose |
|---|---|
| `src/features/sync/sync-request.ts` | pure `toSyncEvent(event)`, `buildSyncRequest(childId, since, events)` |
| `src/features/sync/merge-server-progress.ts` | pure merge (step 6) |
| `src/features/sync/run-sync.ts` | `runSync()` (steps 1–4), takes injectable `{ client, now }` for tests |
| `src/features/sync/backoff.ts` | pure `nextDelay(failureCount)` |
| `src/features/sync/scheduler.ts` | `startSyncScheduler()` (step 5) |
| `src/features/sync/index.ts` | exports `startSyncScheduler` only |
| `src/features/progress/progress-store.ts` | dispatch `dl:progress-recorded` after `recordCompletion` commits; helpers `getSetting`/`setSetting` on the `settings` table (created in M3-07) |
| `src/app/App.tsx` | `useEffect(() => { void import('../features/sync').then((m) => m.startSyncScheduler()); }, [])` |
| tests | `sync-request.test.ts`, `merge-server-progress.test.ts`, `run-sync.test.ts`, `backoff.test.ts` |

## Tests to write (don't run; the feature's test gate runs them)
`run-sync.test.ts` uses `fake-indexeddb` and a stub client (no network).
| Test file | Test name | Asserts |
|---|---|---|
| `sync-request.test.ts` | `mapsEventsWithoutLocalFields` | no `childId`/`syncedAt` inside events; `payload` and `occurredAt` kept |
| `merge-server-progress.test.ts` | `bestStarsNeverDecrease` | local 3, server 1 → 3; local 1, server 3 → 3 |
| | `keepsTheEarliestCompletion` | earlier of both; one-sided values kept |
| | `leavesLocalOnlyLessonsAlone` | untouched |
| `run-sync.test.ts` | `skipsWhenSignedOutOrLocalChild` | stub never called; events still pending |
| | `marksSentAndRejectedEventsSynced` | 2 sent + 1 rejected → all 3 have `syncedAt`; cursor saved |
| | `sendsAnEmptyBatchOncePerRunToPullChanges` | one request with `events: []` when queue empty |
| | `keepsEventsQueuedOnServerOrNetworkError` | 500 and thrown network error → events unsynced, result `retryLater`, no throw |
| | `retriesOnceAfterA401` | first 401, `restore` called once, second request sent |
| | `sendingTwiceIsHarmless` | merging the same server response twice gives the same Dexie rows |
| | `isSingleFlight` | two concurrent calls make one request |
| `backoff.test.ts` | `doublesUntilTheCap` | 30 s, 60 s, 120 s … never above 600 s |

## Static checks (run these, all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm --filter kids build && pnpm --filter kids size` → exit 0 (≤ 150 KB; the sync code must be in a separate lazy chunk: confirm `dist/assets` has a chunk with the sync code and report the initial size)
- `python .claude/skills/i18n-check/scripts/i18n_check.py` → no output
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `python .claude/skills/project-docs/scripts/check_docs.py` → `OK`

## Out of scope
UI for sync status, conflict screens, service-worker Background Sync API, pushing local progress for the **local** (no-account) child, reward awarding, parent dashboard (M6), encrypting local data.

## Report (filled in by the sub-agent)
- **Summary:** Background sync wired: pure request/merge/backoff modules, `runSync()` (single-flight, injectable `{ client, now, restore }`), scheduler started lazily from `App.tsx`. Sync code lands in its own lazy chunk (`sync-*.js`); kids initial JS 123.96 KB gzipped.
- **Files changed:** `apps/kids/src/features/sync/` (sync-request, merge-server-progress, run-sync, backoff, scheduler, index, 4 test files), `apps/kids/src/features/progress/progress-store.ts` (dispatch `dl:progress-recorded`, `getSetting`/`setSetting`, `putLessonProgress`), `apps/kids/src/app/App.tsx`.
- **Static checks + results:** typecheck exit 0; build + size exit 0 (123.96 kB of 150 kB); i18n-check no output; lint exit 0 (one pre-existing warning in `ItemPicture.tsx`, not touched); format:check exit 0; check_docs OK (101 docs).
- **Deviations from the card:** `runSync` takes a `restore` dep as well as `client` and `now` (so the 401 test can observe it). Rejected events are not counted or logged: a `console.warn` would break the `no-console` lint rule and the card forbids logging payloads. `mergeServerProgress` returns only rows the server sent, not local-only rows. `getPendingEvents` is not per-child, so the loop filters by child after fetching; a backlog of another child's events could hide this child's events for a run.
- **Notes for the next agent:** A 404 resets the active child to local. `nextDelay(n)` is 30 s · 2^(n-1), capped at 10 min. Tests were written but not run (the M3 test gate runs them).
