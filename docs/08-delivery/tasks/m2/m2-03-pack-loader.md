---
category: delivery
title: "M2-03 Pack loader: Cache Storage, validation, prefetch"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/overview.md
  - 03-content/lesson-pack-format.md
id: M2-03
milestone: M2
feature: M2-FB
type: build
wave: 3
depends_on: [M2-22]
model: haiku
owns: [apps/kids/src/features/packs/]
---

# M2-03 Pack loader: Cache Storage, validation, prefetch

## Goal
Load the catalog and lesson packs so play never waits on the network once a pack has been seen ([architecture overview](../../../04-architecture/overview.md): packs in Cache Storage, prefetch the next lessons on a good connection). Every file is validated against `@dreamylearn/lesson-schema` before use. A broken or missing file becomes a calm error state for the screen, never a crash.

| File | Strategy | Why |
|---|---|---|
| `/packs/catalog.json` | **network-first**, cache fallback | it changes when lessons are added |
| `/packs/{id}/v{n}/…` | **cache-first** | published packs are immutable |

## Files
| File | Purpose |
|---|---|
| `features/packs/pack-urls.ts` | URL builders |
| `features/packs/pack-cache.ts` + `.test.ts` | `cachedFetch` over Cache Storage |
| `features/packs/load-pack.ts` + `.test.ts` | `loadCatalog`, `loadLessonPack`, `loadManifest`, `prefetchFiles`, `shouldPrefetch`, `browserConnection` |
| `features/packs/use-load.ts` + `.test.tsx` | `useLoad`, `useCatalog` |
| `features/packs/index.ts` | Public API |
| `features/packs/testing/memory-cache.ts` | In-memory Cache Storage for tests |

`features/…` = `apps/kids/src/features/…`.

## Steps
1. **`pack-urls.ts`**
```ts
export const PACKS_BASE = '/packs';
export type PackRef = { lessonId: string; version: number };

export function catalogUrl(): string {
  return `${PACKS_BASE}/catalog.json`;
}

export function packFileUrl(ref: PackRef, file: string): string {
  return `${PACKS_BASE}/${encodeURIComponent(ref.lessonId)}/v${ref.version}/${encodeURIComponent(file)}`;
}
```
2. **`pack-cache.ts`**
```ts
export const PACK_CACHE_NAME = 'dl-packs-v1';
export type FetchStrategy = 'cache-first' | 'network-first';

async function openPackCache(): Promise<Cache | null> {
  if (!('caches' in globalThis)) return null; // old browsers and tests without a cache: plain fetch
  try {
    return await caches.open(PACK_CACHE_NAME);
  } catch {
    return null;
  }
}

export async function cachedFetch(url: string, strategy: FetchStrategy): Promise<Response> {
  const cache = await openPackCache();
  if (strategy === 'cache-first' && cache) {
    const hit = await cache.match(url);
    if (hit) return hit;
  }
  try {
    const response = await fetch(url);
    if (response.ok) {
      await cache?.put(url, response.clone());
      return response;
    }
    return (await cache?.match(url)) ?? response;
  } catch (error) {
    const hit = await cache?.match(url);
    if (hit) return hit;
    throw error;
  }
}
```
3. **`load-pack.ts`**
```ts
import {
  type Catalog, type LessonPack, type PackFile, type PackManifest,
  validateCatalog, validateLessonPack, validateManifest,
} from '@dreamylearn/lesson-schema';

import { cachedFetch, type FetchStrategy } from './pack-cache';
import { catalogUrl, packFileUrl, type PackRef } from './pack-urls';

export class PackLoadError extends Error {
  constructor(message: string, readonly url: string) {
    super(message);
    this.name = 'PackLoadError';
  }
}

async function loadJson(url: string, strategy: FetchStrategy): Promise<unknown> {
  let response: Response;
  try {
    response = await cachedFetch(url, strategy);
  } catch {
    throw new PackLoadError('offline and not cached', url);
  }
  if (!response.ok) throw new PackLoadError(`HTTP ${response.status}`, url);
  try {
    return await response.json();
  } catch {
    throw new PackLoadError('not valid JSON', url);
  }
}
```
   Then:
   - `loadCatalog(): Promise<Catalog>`: `loadJson(catalogUrl(), 'network-first')`, `validateCatalog`; on `!ok` throw `PackLoadError(errors.join('; '), url)`.
   - `loadLessonPack(ref: PackRef): Promise<LessonPack>`: `packFileUrl(ref, 'lesson.json')`, `'cache-first'`, `validateLessonPack`; also throw when `value.lessonId !== ref.lessonId` (message `lesson id mismatch`).
   - `loadManifest(ref: PackRef): Promise<PackManifest>`: `packFileUrl(ref, 'manifest.json')`, `'cache-first'`, `validateManifest`; throw on `lessonId` or `version` mismatch.
   - `prefetchFiles(ref: PackRef, files: PackFile[]): Promise<number>`: for each file in order, `cachedFetch(packFileUrl(ref, file.path), 'cache-first')`; count `ok` responses; **swallow** every error (prefetch is best effort); return the count.
   - Connection check:
```ts
export type ConnectionInfo = { saveData?: boolean; effectiveType?: string };

export function shouldPrefetch(connection: ConnectionInfo | undefined): boolean {
  if (!connection) return true; // browsers without the API: assume a normal connection
  if (connection.saveData) return false;
  return connection.effectiveType !== 'slow-2g' && connection.effectiveType !== '2g';
}

export function browserConnection(): ConnectionInfo | undefined {
  return (navigator as Navigator & { connection?: ConnectionInfo }).connection;
}
```
4. **`use-load.ts`**
```ts
export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'ready'; value: T }
  | { status: 'error'; error: unknown };

/** `load` must be stable (a module function or useCallback); `key` null means "nothing to load yet". */
export function useLoad<K, T>(key: K | null, load: (key: K) => Promise<T>): LoadState<T> & { reload: () => void } {
  // state + a `version` counter; effect on [key, load, version]:
  //   key === null → stay 'loading'; else set 'loading', call load(key), set 'ready' or 'error'
  //   ignore results that arrive after unmount or after key/version changed (an `active` flag)
  // reload = () => setVersion((v) => v + 1)
}

export function useCatalog() {
  return useLoad('catalog', loadCatalog);
}
```
5. **`testing/memory-cache.ts`**: a tiny stand-in for tests:
```ts
export function installMemoryCaches(): Map<string, Response> {
  const store = new Map<string, Response>();
  const cache = {
    match: async (url: string) => store.get(url)?.clone(),
    put: async (url: string, response: Response) => void store.set(url, response),
  };
  Object.defineProperty(globalThis, 'caches', { value: { open: async () => cache }, configurable: true });
  return store;
}
export function removeMemoryCaches(): void {
  Reflect.deleteProperty(globalThis, 'caches');
}
```
6. **`index.ts`**: export everything above except `testing/` (`PACK_CACHE_NAME`, `cachedFetch`, URL builders, `PackRef`, the loaders, `PackLoadError`, `prefetchFiles`, `shouldPrefetch`, `browserConnection`, `ConnectionInfo`, `useLoad`, `useCatalog`, `LoadState`).

## Tests to write (don't run; gate M2-TB runs them)
Mock `fetch` with `vi.stubGlobal('fetch', vi.fn(...))` returning `new Response(JSON.stringify(body), { status })`; restore with `vi.unstubAllGlobals()` and `removeMemoryCaches()` in `afterEach`. Fixtures: `buildCatalog`, `buildLessonPack`, `buildManifest` from `@dreamylearn/lesson-schema/testing`.
| Test file | Test name | Asserts |
|---|---|---|
| `pack-cache.test.ts` | `cache-first uses the cache` | store holds the URL → `fetch` not called |
| | `cache-first stores what it fetched` | empty store → fetched, then the store has the URL |
| | `network-first prefers the network` | store has an old body, fetch returns a new one → the new body |
| | `network-first falls back offline` | fetch rejects (`new TypeError('offline')`) → the cached body |
| | `works without Cache Storage` | no `installMemoryCaches()` → plain fetch result |
| `load-pack.test.ts` | `loads and validates the catalog` | valid body → `islands.length` 5 |
| | `rejects an invalid catalog` | `{ schemaVersion: 2 }` → rejects with `PackLoadError` |
| | `loads a lesson pack from the right URL` | `fetch` called with `/packs/lang-letters-01/v1/lesson.json` |
| | `rejects a pack for another lesson` | body's `lessonId` differs → rejects with message `lesson id mismatch` |
| | `offline without cache is a load error` | fetch rejects, empty store → `PackLoadError` with `offline and not cached` |
| | `prefetch caches files and ignores failures` | 2 files, second fetch rejects → resolves `1`; the store has the first URL |
| | `no prefetch on save-data or 2g` | `shouldPrefetch({ saveData: true })` false; `{ effectiveType: '2g' }` false; `{ effectiveType: '4g' }` true; `undefined` true |
| `use-load.test.tsx` | `goes from loading to ready` | `renderHook(() => useLoad('k', load))` with a resolving `load` → `'loading'` then `'ready'` with the value |
| | `reports errors` | rejecting `load` → `'error'` |
| | `waits for a key` | `useLoad(null, load)` → `'loading'`, `load` not called |
| | `reload loads again` | `act(() => result.current.reload())` → `load` called twice |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Choosing which files to prefetch (M2-25 + M2-07), building the pack files (M2-27), screens.

## Report (filled in by the sub-agent)
- **Summary:** Added the pack loader in `apps/kids/src/features/packs/`: URL builders, `cachedFetch` over Cache Storage (cache-first and network-first), `loadCatalog` / `loadLessonPack` / `loadManifest` with `@dreamylearn/lesson-schema` validation, best-effort `prefetchFiles`, `shouldPrefetch` / `browserConnection`, `useLoad` / `useCatalog` hooks, an in-memory cache for tests, and the public `index.ts`. Tests written per the card, not run.
- **Files changed:** `apps/kids/src/features/packs/{index.ts, pack-urls.ts, pack-cache.ts, pack-cache.test.ts, load-pack.ts, load-pack.test.ts, use-load.ts, use-load.test.tsx, testing/memory-cache.ts}`; this card's Report section.
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0; `pnpm lint` exit 0 (one pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not in `owns`); `pnpm format:check` exit 0.
- **Deviations from the card:** `useLoad` is written without a synchronous `setState` in the effect (lint rule `react-hooks/set-state-in-effect` rejects the card's loading reset). The status is instead derived from the last settled request (key + version), so the behavior is the same: loading until the current key/version settles, then ready or error. Test `use-load.test.tsx` uses `waitFor` for async transitions.
- **Notes for the next agent:** `pnpm install --frozen-lockfile` was needed in this worktree (no `node_modules`). `load-pack.test.ts` builds the prefetch file list with literal `PackFile` objects. `useLoad` compares keys with `===`, so pass primitive keys.
