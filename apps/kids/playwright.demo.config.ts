import { defineConfig } from '@playwright/test';

import baseConfig from './playwright.config';

const PHONE = { width: 390, height: 844 };
const COMPUTER = { width: 1280, height: 720 };

// Slow recordings for the user to watch: `pnpm --filter kids e2e:demo`, videos in demo-results/, which other runs leave alone.
export default defineConfig({
  ...baseConfig,
  testDir: './e2e-demo',
  outputDir: 'demo-results',
  timeout: 180_000,
  retries: 0,
  use: { ...baseConfig.use, trace: 'off', launchOptions: { slowMo: 350 } },
  projects: [
    { name: 'computer', use: { viewport: COMPUTER, video: { mode: 'on', size: COMPUTER } } },
    {
      name: 'phone',
      use: {
        viewport: PHONE,
        isMobile: true,
        hasTouch: true,
        video: { mode: 'on', size: PHONE },
      },
    },
  ],
});
