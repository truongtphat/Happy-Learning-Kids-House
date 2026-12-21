import { defineConfig } from '@playwright/test';

import baseConfig from './playwright.config';

// Review run: records a video of every test and writes an HTML report you can watch.
// Run `pnpm --filter kids e2e:review`, then `pnpm --filter kids e2e:report`.
export default defineConfig({
  ...baseConfig,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  outputDir: 'test-results',
  use: {
    ...baseConfig.use,
    video: { mode: 'on', size: { width: 1280, height: 720 } },
    trace: 'on',
  },
});
