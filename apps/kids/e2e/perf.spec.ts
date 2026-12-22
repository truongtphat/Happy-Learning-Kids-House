import { expect, type Page, test } from '@playwright/test';

import { openForChild } from './open-child';

const THREE_G = {
  offline: false,
  latency: 300,
  downloadThroughput: (750 * 1024) / 8,
  uploadThroughput: (250 * 1024) / 8,
};

async function throttle(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', THREE_G);
}

async function timeToWelcome(page: Page, action: () => Promise<unknown>): Promise<number> {
  const start = Date.now();
  await action();
  await expect(page.getByRole('heading', { name: 'Hello, Explorer!' })).toBeVisible({
    timeout: 15_000,
  });
  return Date.now() - start;
}

function desktopOnly(): void {
  test.skip(test.info().project.name !== 'desktop', 'timing runs once, on the desktop project');
}

test('first visit shows the welcome screen within 3 s', async ({ page }) => {
  desktopOnly();
  await throttle(page);
  const ms = await timeToWelcome(page, () => page.goto('/', { waitUntil: 'commit' }));
  test.info().annotations.push({ type: 'timing', description: `first visit ${ms} ms` });
  expect(ms).toBeLessThanOrEqual(3000);
});

test('repeat visit is instant from the service worker', async ({ page }) => {
  desktopOnly();
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await throttle(page);
  const ms = await timeToWelcome(page, () => page.reload({ waitUntil: 'commit' }));
  test.info().annotations.push({ type: 'timing', description: `repeat visit ${ms} ms` });
  expect(ms).toBeLessThanOrEqual(1000);
});

test('the lesson player loads only when a lesson starts', async ({ page }) => {
  desktopOnly();
  const requestedScripts: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('.js')) requestedScripts.push(request.url());
  });

  await openForChild(page);
  await page.goto('/map');
  await expect(page.getByText('Your world')).toBeVisible();
  const scriptsBeforeLesson = new Set(requestedScripts);

  await page.getByRole('button', { name: 'Language, 0 stars', exact: true }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tap the letter you hear' })).toBeVisible();

  expect(requestedScripts.some((url) => !scriptsBeforeLesson.has(url))).toBe(true);
});
