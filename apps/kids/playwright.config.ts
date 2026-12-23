import { defineConfig } from '@playwright/test';

// Locally `PLAYWRIGHT_CHANNEL=msedge` uses the installed Edge; CI uses Playwright's Chromium.
const channel = process.env.PLAYWRIGHT_CHANNEL;

/** Stands in for the Studio in the embedding tests; nothing listens there. */
export const STUDIO_ORIGIN = 'http://localhost:4174';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    channel,
    serviceWorkers: 'allow',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'phone',
      use: { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true },
    },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: 'desktop', use: { viewport: { width: 1366, height: 768 } } },
  ],
  webServer: {
    command: 'pnpm build && pnpm preview --port 4173 --strictPort',
    env: { VITE_ADMIN_ORIGIN: STUDIO_ORIGIN },
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
