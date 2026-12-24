import { defineConfig } from '@playwright/test';

// Journeys that need the real API. Start the stack first (run-local skill), then
// `pnpm --filter kids e2e:stack`. Videos land in test-results/, report in playwright-report/.
export default defineConfig({
  testDir: './e2e-stack',
  timeout: 90_000,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: process.env.KIDS_URL ?? 'http://localhost:5173',
    // The phone address of the run-local skill has a throwaway certificate.
    ignoreHTTPSErrors: true,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    video: { mode: 'on', size: { width: 1280, height: 720 } },
    trace: 'on',
    // Slower for recordings that a person watches, for example 350.
    launchOptions: { slowMo: Number(process.env.SLOW_MO ?? 0) },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 768 } } },
    {
      name: 'phone',
      use: { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true },
    },
  ],
});
