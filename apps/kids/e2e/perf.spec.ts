import { expect, type Page, test } from '@playwright/test';

import { openForChild } from './open-child';
import { answerRight } from './solve';

// Recording a trace copies the page around every tap, and the test would time that too.
test.use({ trace: 'off' });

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

const SLOW_CPU = 4;
const CELEBRATION_MS = 4_500;
const LONGEST_TASK_MS = 100;

for (const { lessonId, scene } of [
  { lessonId: 'lang-letters-01', scene: 'forest' },
  { lessonId: 'math-count-01', scene: 'sea' },
]) {
  test(`on 3G the answers of ${lessonId} do not wait for the ${scene}`, async ({ page }) => {
    desktopOnly();
    await openForChild(page);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.waitForLoadState('networkidle');
    await throttle(page);

    const start = Date.now();
    await page.goto(`/lesson/${lessonId}`, { waitUntil: 'commit' });
    await expect(page.locator('[data-activity-area] button').first()).toBeVisible({
      timeout: 15_000,
    });
    const ms = Date.now() - start;

    test.info().annotations.push({ type: 'timing', description: `first question ${ms} ms` });
    expect(ms).toBeLessThanOrEqual(3000);
  });

  test(`the celebration in the ${scene} runs smoothly on a slow device`, async ({ page }) => {
    desktopOnly();
    test.skip(
      !!process.env.CI,
      'CI machines differ too much in speed; the milestone gate runs it.',
    );
    await openForChild(page);
    await page.goto(`/lesson/${lessonId}`);
    await expect(page.locator('[data-friend]').first()).toBeVisible();
    await page.waitForLoadState('networkidle');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW_CPU });
    await page.evaluate(() => {
      const tasks: number[] = [];
      Object.assign(window, { longTasks: tasks });
      new PerformanceObserver((list) => {
        for (const task of list.getEntries()) tasks.push(Math.round(task.duration));
      }).observe({ type: 'longtask' });
    });

    await answerRight(page, lessonId, async () => {
      await page.evaluate(() => (window as unknown as { longTasks: number[] }).longTasks.splice(0));
    });
    await page.waitForTimeout(CELEBRATION_MS);

    const longest = await page.evaluate(() =>
      Math.max(0, ...(window as unknown as { longTasks: number[] }).longTasks),
    );
    test.info().annotations.push({ type: 'timing', description: `longest task ${longest} ms` });
    expect(longest).toBeLessThanOrEqual(LONGEST_TASK_MS);
  });
}
