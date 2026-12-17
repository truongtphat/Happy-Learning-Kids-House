---
category: delivery
title: "M2-05 Local progress store (Dexie) + event queue"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/data-model.md
  - 04-architecture/overview.md
id: M2-05
milestone: M2
feature: M2-FB
type: build
wave: 1
depends_on: []
model: haiku
owns: [apps/kids/src/features/progress/, apps/kids/package.json, apps/kids/.size-limit.json]
---

# M2-05 Local progress store (Dexie) + event queue

## Goal
Progress is saved on the device first (offline-first rule): every progress event goes into an IndexedDB queue for a later sync (M3), and each lesson's best result is kept locally so the map and island screens can show stars. Dexie is **loaded lazily** so it stays out of the initial bundle (the kids app is at ~120 of its 150 KB budget). Shapes follow the [data model](../../../04-architecture/data-model.md) (`progress_event`, `lesson_progress`).

## Files
| File | Purpose |
|---|---|
| `features/progress/progress-types.ts` | Types + `LOCAL_CHILD_ID` |
| `features/progress/merge.ts` + `.test.ts` | Pure merge rule |
| `features/progress/db.ts` | Dexie database (only imported dynamically) |
| `features/progress/progress-store.ts` + `.test.ts` | Store API |
| `features/progress/use-lesson-progress.ts` | React hook for screens |
| `features/progress/index.ts` | Public API of the feature |
| `apps/kids/package.json` | `dexie` dependency, `fake-indexeddb` dev dependency |
| `apps/kids/.size-limit.json` | Measure the **initial** chunk only |

`features/…` means `apps/kids/src/features/…`.

## Steps
1. `pnpm --filter kids add dexie` and `pnpm --filter kids add -D fake-indexeddb`.
2. **`progress-types.ts`**
```ts
export const LOCAL_CHILD_ID = 'local-child'; // one local profile until parent accounts exist (M3)

export type ProgressEventType = 'started' | 'answered' | 'completed';
export type ProgressEvent = {
  id: string; // client-generated UUID, so syncing twice is safe
  childId: string;
  lessonId: string;
  lessonVersion: number;
  activityId?: string;
  type: ProgressEventType;
  payload: Record<string, unknown>;
  occurredAt: string; // ISO time
  syncedAt?: string;
};
export type NewProgressEvent = Omit<ProgressEvent, 'id' | 'occurredAt' | 'childId' | 'syncedAt'>;
export type LessonProgress = {
  childId: string;
  lessonId: string;
  bestStars: number;
  completedAt?: string;
  attempts: number;
};
export type LessonCompletion = { lessonId: string; lessonVersion: number; stars: number };
```
3. **`merge.ts`** (merge rule: best stars = max, a completion is never undone):
```ts
export function mergeCompletion(
  existing: LessonProgress | undefined,
  completion: { childId: string; lessonId: string; stars: number; completedAt: string },
): LessonProgress {
  return {
    childId: completion.childId,
    lessonId: completion.lessonId,
    bestStars: Math.max(existing?.bestStars ?? 0, completion.stars),
    completedAt: existing?.completedAt ?? completion.completedAt,
    attempts: (existing?.attempts ?? 0) + 1,
  };
}
```
4. **`db.ts`**
```ts
import Dexie, { type EntityTable } from 'dexie';

import type { LessonProgress, ProgressEvent } from './progress-types';

export class ProgressDatabase extends Dexie {
  progressEvents!: EntityTable<ProgressEvent, 'id'>;
  lessonProgress!: Dexie.Table<LessonProgress, [string, string]>;

  constructor() {
    super('dreamylearn');
    this.version(1).stores({
      progressEvents: 'id, childId, occurredAt',
      lessonProgress: '[childId+lessonId], childId',
    });
  }
}

export const progressDatabase = new ProgressDatabase();
```
5. **`progress-store.ts`**: every function gets the database through `const { progressDatabase } = await import('./db');` (inside a small `async function database()`), **never a static import**, so Vite puts Dexie in its own chunk.
   - `recordEvent(event: NewProgressEvent): Promise<ProgressEvent>`: builds `{ ...event, id: crypto.randomUUID(), childId: LOCAL_CHILD_ID, occurredAt: new Date().toISOString() }`, adds it, returns it.
   - `recordCompletion(completion: LessonCompletion): Promise<LessonProgress>`: in one `db.transaction('rw', db.progressEvents, db.lessonProgress, …)`: add a `completed` event (`payload: { stars }`), read the existing row by `[LOCAL_CHILD_ID, lessonId]`, `put(mergeCompletion(existing, …))`, return the merged row.
   - `getAllLessonProgress(): Promise<LessonProgress[]>`: rows where `childId` equals `LOCAL_CHILD_ID`.
   - `getPendingEvents(limit = 100): Promise<ProgressEvent[]>`: oldest first (`orderBy('occurredAt')`), `filter((event) => !event.syncedAt)`, `limit(limit)`.
   - `markEventsSynced(ids: string[], syncedAt: string): Promise<void>`: `bulkUpdate` each id with `{ syncedAt }`.
6. **`use-lesson-progress.ts`**
```ts
export function useLessonProgress(): { progress: Record<string, LessonProgress>; ready: boolean } {
  // state starts {} / false; on mount: getAllLessonProgress() → map by lessonId → ready = true.
  // Errors (e.g. private mode without IndexedDB) leave progress empty but still set ready = true:
  // the map must never block on storage.
}
```
   Guard against setting state after unmount (an `active` flag in the effect).
7. **`index.ts`**: export the five store functions, `useLessonProgress`, `mergeCompletion`, `LOCAL_CHILD_ID` and the types. Do **not** export anything from `db.ts`.
8. **`.size-limit.json`**: the budget is for the **initial** JS, so measure only the entry chunk:
```json
[{ "name": "kids initial JS", "path": "dist/assets/index-*.js", "limit": "150 KB", "gzip": true }]
```

## Tests to write (don't run; gate M2-TB runs them)
`progress-store.test.ts` starts with `import 'fake-indexeddb/auto';`. In `beforeEach`, clear both tables (`const { progressDatabase } = await import('./db'); await progressDatabase.progressEvents.clear(); await progressDatabase.lessonProgress.clear();`).
| Test file | Test name | Asserts |
|---|---|---|
| `merge.test.ts` | `first completion` | no existing → `bestStars` = stars, `attempts: 1`, `completedAt` set |
| | `keeps the best stars` | existing 3, new 1 → `bestStars: 3`, `attempts` + 1 |
| | `never undoes a completion` | existing `completedAt: '2026-01-01…'` → unchanged after a new completion |
| `progress-store.test.ts` | `records an event with id and time` | returned event has a UUID-shaped `id`, `childId: 'local-child'`, an ISO `occurredAt` |
| | `queues events until they are synced` | 2 events → `getPendingEvents()` length 2; `markEventsSynced([first.id], …)` → length 1 |
| | `returns pending events oldest first` | two events (fake timers or set `occurredAt` order) → first recorded comes first |
| | `completion stores best stars and an event` | `recordCompletion({ lessonId: 'l1', lessonVersion: 1, stars: 2 })` then `stars: 1` → `getAllLessonProgress()` has `bestStars: 2`, `attempts: 2`; pending events include 2 `completed` events |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm --filter kids build` → exit 0 (no screen imports the store yet; M2-06 checks that Dexie lands in its own chunk)
- `pnpm --filter kids size` → passes (initial chunk ≤ 150 KB)
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Syncing to the API (M3), child profiles (M3), using the store in screens (M2-06, M2-07, M2-24).

## Report (filled in by the sub-agent)
- **Summary:** Added the local progress store under `apps/kids/src/features/progress/`: types, pure `mergeCompletion`, Dexie DB loaded only via dynamic import, store API (record event/completion, lesson progress, pending events, mark synced), `useLessonProgress` hook and the feature's public `index.ts`. Added `dexie` and `fake-indexeddb` to the kids app. Initial JS chunk is 120.88 kB gzipped (limit 150 kB); Dexie is not in the entry chunk.
- **Files changed:** `apps/kids/src/features/progress/{progress-types.ts,merge.ts,merge.test.ts,db.ts,progress-store.ts,progress-store.test.ts,use-lesson-progress.ts,index.ts}`, `apps/kids/package.json`, `apps/kids/.size-limit.json`, `pnpm-lock.yaml`.
- **Static checks + results:** `pnpm --filter kids typecheck` pass; `pnpm --filter kids build` pass; `pnpm --filter kids size` pass (120.88 kB / 150 kB); `pnpm lint` pass; `pnpm format:check` pass. Tests were written but not run, per the card.
- **Deviations from the card:** `progress-store.test.ts` uses `pending[0]?.id` instead of `pending[0].id` to satisfy `strict` TypeScript (no assertion change). `eslint --fix` sorted imports and exports in the new feature files only.
- **Notes for the next agent:** `recordCompletion` generates its `completed` event id and timestamp inside the transaction, so the stored event and the merged row share one `completedAt`. The `ProgressDatabase` class is exported from `db.ts` for tests only; the feature `index.ts` does not re-export it.
