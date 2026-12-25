import { defineConfig } from '@playwright/test';

const MEASURED = /-smooth\.spec\.ts/;
const DESKTOP = { viewport: { width: 1366, height: 768 } };

// Journeys that need the real API. Start the stack first (run-local skill), then
// `pnpm --filter admin e2e:stack`. Videos land in test-results/, report in playwright-report/.
export default defineConfig({
  testDir: './e2e-stack',
  timeout: 90_000,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: process.env.ADMIN_URL ?? 'http://localhost:5174',
    channel: process.env.PLAYWRIGHT_CHANNEL,
    video: { mode: 'on', size: { width: 1280, height: 720 } },
    trace: 'on',
    // Slower for recordings that a person watches, for example 350.
    launchOptions: { slowMo: Number(process.env.SLOW_MO ?? 0) },
  },
  projects: [
    { name: 'desktop', testIgnore: MEASURED, use: DESKTOP },
    {
      name: 'phone',
      testIgnore: MEASURED,
      use: { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true },
    },
    // Alone, after the others: browsers next to it take the time that it measures.
    { name: 'measured', testMatch: MEASURED, use: DESKTOP, dependencies: ['desktop', 'phone'] },
  ],
});
