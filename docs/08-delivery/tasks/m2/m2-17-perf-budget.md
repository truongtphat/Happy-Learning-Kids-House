---
category: delivery
title: "M2-17 Performance budget on the 3G profile"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/overview.md
id: M2-17
milestone: M2
feature: M2-FE
type: build
wave: 7
depends_on: [M2-16]
model: haiku
owns: [apps/kids/e2e/perf.spec.ts]
---

# M2-17 Performance budget on the 3G profile

## Goal
Measure the [performance budgets](../../../04-architecture/overview.md#performance-budgets-enforced-in-ci-where-possible) on the 3G test profile (750 kbit/s down, 250 kbit/s up, 300 ms RTT): the first screen shows within **3 s** on a first visit and **1 s** on a repeat visit from the service worker, and the lesson player isn't downloaded before a lesson starts. The initial-JS size budget is already enforced by `pnpm --filter kids size`.

## Files
| File | Purpose |
|---|---|
| `apps/kids/e2e/perf.spec.ts` | Timing tests (desktop project only) |

## Steps
1. **`perf.spec.ts`**
```ts
import { expect, type Page, test } from '@playwright/test';

const THREE_G = { offline: false, latency: 300, downloadThroughput: (750 * 1024) / 8, uploadThroughput: (250 * 1024) / 8 };

async function throttle(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', THREE_G);
}

async function timeToWelcome(page: Page, action: () => Promise<unknown>): Promise<number> {
  const start = Date.now();
  await action();
  await expect(page.getByRole('heading', { name: 'Hello, Explorer!' })).toBeVisible({ timeout: 15_000 });
  return Date.now() - start;
}

function desktopOnly(): void {
  test.skip(test.info().project.name !== 'desktop', 'timing runs once, on the desktop project');
}
```
   Call `desktopOnly()` as the first line of every test (an empty `({}, testInfo)` hook would break ESLint's `no-empty-pattern`).
   Tests (each records its number with `test.info().annotations.push({ type: 'timing', description: `first visit ${ms} ms` })` so the gate can report it):
   - `first visit shows the welcome screen within 3 s`: `throttle(page)`; `ms = await timeToWelcome(page, () => page.goto('/', { waitUntil: 'commit' }))`; `expect(ms).toBeLessThanOrEqual(3000)`.
   - `repeat visit is instant from the service worker`: `goto('/')` (no throttle), `await page.evaluate(async () => { await navigator.serviceWorker.ready; })`, `page.reload()` once so the worker controls the page; then `throttle(page)` and `ms = await timeToWelcome(page, () => page.reload({ waitUntil: 'commit' }))`; `expect(ms).toBeLessThanOrEqual(1000)`.
   - `the lesson player loads only when a lesson starts`: collect `page.on('request')` URLs; `goto('/')`, then `goto('/map')` and wait for `Your world`; remember the `.js` URLs requested so far; then click `Language, 0 stars`, `Play`, and wait for the heading `Which one is the letter A?` → at least one **new** `.js` URL was requested (the lazy lesson-player chunk).

## Tests to write
The spec above (don't run it; gate M2-TE runs it).

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm --filter kids exec playwright test --list` → now also lists the 3 perf tests (shown per project; they skip outside `desktop`)
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Fixing a missed budget (the orchestrator decides the fix from the gate's numbers), Lighthouse CI, low-end Android frame-rate testing (M7).

## Report (filled in by the sub-agent)
- **Summary:** Added `apps/kids/e2e/perf.spec.ts` with three desktop-only timing tests (first visit within 3 s, repeat visit from the service worker within 1 s, lesson player chunk loaded only when a lesson starts). Tests were not run; gate M2-TE runs them.
- **Files changed:** `apps/kids/e2e/perf.spec.ts` (new), this card's Report section.
- **Static checks + results:**
  - `pnpm --filter kids typecheck`: exit 0
  - `pnpm --filter kids exec playwright test --list`: lists the 3 perf tests per project (21 tests total)
  - `pnpm lint`: exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, outside `owns`)
  - `pnpm format:check`: exit 0
- **Deviations from the card:** none in content. Ran Prettier on the new spec file so it passes `format:check`.
- **Notes for the next agent:** The third test waits for the text `Your world` via `getByText`. The first-visit and repeat-visit tests depend on the `Hello, Explorer!` heading on `/`.
