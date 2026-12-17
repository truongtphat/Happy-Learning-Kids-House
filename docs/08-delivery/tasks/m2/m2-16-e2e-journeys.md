---
category: delivery
title: "M2-16 E2E: lesson journey, offline, progress, EN/VI on phone, iPad and desktop"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 07-engineering/testing-and-refactoring.md
  - 02-brand/ux-ui-guidelines.md
id: M2-16
milestone: M2
feature: M2-FE
type: build
wave: 6
depends_on: [M2-07, M2-15, M2-20, M2-24, M2-27]
model: haiku
owns: [apps/kids/e2e/, apps/kids/playwright.config.ts, apps/kids/package.json, apps/kids/tsconfig.json, apps/kids/vite.config.ts, .github/workflows/ci.yml]
---

# M2-16 E2E: lesson journey, offline, progress, EN/VI on phone, iPad and desktop

## Goal
Playwright tests for the critical child journeys ([testing doc](../../../07-engineering/testing-and-refactoring.md): a few journeys, incl. offline), run on three device projects (phone 375 × 667 touch, iPad 820 × 1180 touch, laptop 1366 × 768) against the production build with its service worker. CI runs them with Playwright's Chromium; on the dev machine they can drive the installed Edge (`PLAYWRIGHT_CHANNEL=msedge`), so no browser download is needed locally.

## Files
| File | Purpose |
|---|---|
| `apps/kids/playwright.config.ts` | Projects, web server |
| `apps/kids/e2e/solve.ts` | Helper: answers any activity correctly from its lesson data |
| `apps/kids/e2e/journey.spec.ts` | The journeys |
| `apps/kids/package.json` | `@playwright/test` dev dependency, `e2e` script |
| `apps/kids/tsconfig.json` | Include `e2e` and `playwright.config.ts` |
| `apps/kids/vite.config.ts` | Vitest only picks `src/**` tests (not `e2e/*.spec.ts`) |
| `.github/workflows/ci.yml` | `e2e` job |

## Steps
1. `pnpm --filter kids add -D @playwright/test`. Scripts: `"e2e": "playwright test"`.
2. **`playwright.config.ts`**
```ts
import { defineConfig } from '@playwright/test';

// Locally `PLAYWRIGHT_CHANNEL=msedge` uses the installed Edge; CI uses Playwright's Chromium.
const channel = process.env.PLAYWRIGHT_CHANNEL;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:4173', channel, serviceWorkers: 'allow', trace: 'retain-on-failure' },
  projects: [
    { name: 'phone', use: { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true } },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: 'desktop', use: { viewport: { width: 1366, height: 768 } } },
  ],
  webServer: {
    command: 'pnpm build && pnpm preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
```
3. **`vite.config.ts`**: in `test`, add `include: ['src/**/*.test.{ts,tsx}']`. **`tsconfig.json`**: `"include": ["src", "e2e", "vite.config.ts", "vitest.setup.ts", "playwright.config.ts"]`.
4. **`e2e/solve.ts`**: reads seed lessons from `content/seed/<id>/lesson.json` (`readFileSync(new URL('../../../content/seed/…', import.meta.url))`) typed as `LessonPack` from `@dreamylearn/lesson-schema` (**`import type` only**: the E2E code must not load the package at runtime), and answers each activity like a child would:
```ts
export async function solveActivity(page: Page, activity: Activity, language: 'en' | 'vi' = 'en'): Promise<void> {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  switch (activity.type) {
    case 'tap-choice':
    case 'listen-and-pick': {
      const correct = activity.choices.find((choice) => choice.correct);
      await button(labelText(correct!.label, language)).click();
      break;
    }
    case 'count-objects':
      await button(String(activity.count)).click();
      break;
    case 'sequence':
      for (const item of activity.items) await button(labelText(item.label, language)).click();
      break;
    case 'drag-match':
      for (const pair of activity.pairs) {
        await page.locator(`[data-item-id="${pair.id}"]`).click();
        await page.locator(`[data-target-id="${pair.id}"]`).click();
      }
      break;
  }
  await button(language === 'vi' ? 'Kiểm tra' : 'Check').click();
  await button(language === 'vi' ? 'Tiếp theo' : 'Next').click();
}
```
   with `labelText(label, language)` = the string, or `label[language] ?? label.en` (Language Island content is English, so pass `'en'` for its labels). `export function readSeedLesson(lessonId: string): LessonPack`.
5. **`e2e/journey.spec.ts`**
   - `completes a lesson and keeps the stars after a reload`: `goto('/')` → click `Start` → click `Language, 0 stars` → click `Play` → for each activity of `readSeedLesson('lang-letters-01')`: `solveActivity` → expect heading `You did it!` and text `3 of 3 stars` → click `Back to the island` → expect button `Letters A to E, 3 of 3 stars` → `page.reload()` → the same button is still there.
   - `plays a prefetched lesson offline`: `goto('/')`, `await page.evaluate(async () => { await navigator.serviceWorker.ready; })`, then `goto('/island/language')` and wait until the prefetch stored the pack: `await expect.poll(() => page.evaluate(async () => Boolean(await (await caches.open('dl-packs-v1')).match('/packs/lang-letters-01/v1/lesson.json')))).toBe(true)`. Then `context.setOffline(true)`, `page.reload()`, click `Play`, solve the lesson → `You did it!`.
   - `switches to Vietnamese`: `goto('/')` → click `Tiếng Việt` → heading `Xin chào, nhà thám hiểm!` → click `Bắt đầu` → heading `Thế giới của em` → click `Ngôn ngữ, 0 ngôi sao` → heading `Ngôn ngữ` → `Chơi` → the first prompt is `Đâu là chữ A?`.
   - `no page has horizontal overflow`: for `/`, `/map`, `/island/language`, `/lesson/lang-letters-01` → `document.documentElement.scrollWidth <= window.innerWidth`.
6. **`ci.yml`**: add a job (keep the others unchanged):
```yaml
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version-file: .nvmrc, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter kids exec playwright install --with-deps chromium
      - run: pnpm --filter kids e2e
```

## Tests to write
The spec above (don't run it; gate M2-TE runs it).

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0 (includes `e2e/`)
- `pnpm --filter kids test` → the Vitest run lists **no** `e2e/` files
- `pnpm --filter kids exec playwright test --list` → lists 4 tests × 3 projects = 12
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Performance timing (M2-17), visual review (M2-21), Firefox/WebKit projects (later, when real iOS testing starts).

## Report (filled in by the sub-agent)
- **Summary:** Added Playwright E2E setup for apps/kids: config with phone, tablet and desktop projects, a solve helper, four journey tests (lesson completion with reload, offline play after prefetch, Vietnamese switch, horizontal-overflow check), the `e2e` script, tsconfig/vitest scoping, and an `e2e` CI job. Tests were not run (gate M2-TE).
- **Files changed:** apps/kids/playwright.config.ts, apps/kids/e2e/solve.ts, apps/kids/e2e/journey.spec.ts, apps/kids/package.json (+ @playwright/test), apps/kids/tsconfig.json, apps/kids/vite.config.ts, .github/workflows/ci.yml, pnpm-lock.yaml.
- **Static checks + results:**
  - `pnpm --filter kids typecheck`: exit 0
  - `pnpm --filter kids test`: 31 files, 152 tests pass; no e2e files picked up
  - `pnpm --filter kids exec playwright test --list`: 12 tests (4 x 3 projects)
  - `pnpm lint`: exit 0 (1 pre-existing warning in apps/kids/src/features/activities/shared/ItemPicture.tsx, outside owns, not touched)
  - `pnpm format:check`: exit 0
- **Deviations from the card:** Ran prettier and eslint --fix on the new files so they pass format and lint; the code matches the card otherwise.
- **Notes for the next agent:** The solve helper and journey tests rely on UI labels (Start, Play, Check, Next, Back to the island, etc.) and the cache name dl-packs-v1 from the card. Verify these against the real UI during M2-TE. The ItemPicture.tsx react-refresh warning could be cleaned up in a separate change.
