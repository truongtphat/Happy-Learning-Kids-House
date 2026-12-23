import { expect, type Page, test } from '@playwright/test';

import { openForChild } from './open-child';
import { readSeedLesson, solveActivity } from './solve';

const FOREST_LESSON = 'lang-letters-01';
const SEA_LESSON = 'math-count-01';
const CELEBRATION_MS = 4400;

const background = (page: Page, sceneId: string) =>
  page.locator(`img[src^="/packs/scenes/${sceneId}/"][src$="background.webp"]`);
const cheer = (page: Page) => page.locator('[data-cheer]');
const card = (page: Page) => page.locator('[data-lesson-card]');

const runningAnimations = (page: Page) =>
  page.evaluate(
    () => document.getAnimations().filter(({ playState }) => playState === 'running').length,
  );

async function openLesson(page: Page, lessonId: string): Promise<void> {
  await openForChild(page);
  await page.goto(`/lesson/${lessonId}`);
  await expect(page.locator('[data-activity-area] button').first()).toBeVisible();
}

/** Answers right and stops there, before Next. */
async function answerRight(page: Page, lessonId: string): Promise<void> {
  const stop = new Error('answered');
  const answered = solveActivity(page, readSeedLesson(lessonId).activities[0]!, 'en', async () => {
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible();
    throw stop;
  });
  await expect(answered).rejects.toBe(stop);
}

async function isShown(page: Page, sceneId: string): Promise<boolean> {
  return background(page, sceneId).evaluate(
    (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
  );
}

for (const [lessonId, sceneId, headItem] of [
  [FOREST_LESSON, 'forest', 'leaf-crown'],
  [SEA_LESSON, 'sea', 'diving-mask'],
] as const) {
  test(`${lessonId} is still while the child thinks and lively after a right answer (${sceneId})`, async ({
    page,
  }) => {
    await openLesson(page, lessonId);
    await expect.poll(() => isShown(page, sceneId)).toBe(true);
    await expect(page.locator(`[data-head-item="${headItem}"]`)).toBeVisible();
    expect(await runningAnimations(page)).toBe(0);

    await answerRight(page, lessonId);
    const moving = await runningAnimations(page);
    expect(moving).toBeGreaterThan(3);
    expect(moving).toBeLessThanOrEqual(30);

    await page.waitForTimeout(CELEBRATION_MS + 600);
    expect(await runningAnimations(page)).toBe(0);
    await expect(cheer(page)).toHaveCount(0);
  });
}

test('Next works during the celebration and ends it', async ({ page }) => {
  await openLesson(page, FOREST_LESSON);
  await answerRight(page, FOREST_LESSON);
  await expect(cheer(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(cheer(page)).toHaveCount(0);
  await expect(page.getByText('2 of', { exact: false }).first()).toBeAttached();
});

test('nothing moves with reduced motion, and Nunu is still happy', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLesson(page, SEA_LESSON);
  await expect.poll(() => isShown(page, 'sea')).toBe(true);
  await answerRight(page, SEA_LESSON);
  await expect(page.getByRole('img', { name: 'Nunu is happy' })).toBeVisible();
  await expect(cheer(page)).toBeHidden();
  expect(await runningAnimations(page)).toBe(0);
});

test('a scene that cannot be loaded leaves the plain lesson', async ({ page }) => {
  await page.context().route('**/packs/scenes/**', (route) => route.abort());
  await openLesson(page, FOREST_LESSON);
  await expect(card(page)).toHaveCount(0);
  for (const activity of readSeedLesson(FOREST_LESSON).activities) {
    await solveActivity(page, activity);
  }
  await expect(page.getByRole('heading', { name: 'You did it!' })).toBeVisible();
});

test('scene and lesson pictures show offline before the lesson was ever opened', async ({
  page,
  context,
}) => {
  await openForChild(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.goto('/island/math');
  const savedPictures = () =>
    page.evaluate(async () => {
      const saved = await (await caches.open('dl-packs-v1')).keys();
      const paths = saved.map(({ url }) => new URL(url).pathname);
      return [
        paths.some((path) => path.startsWith('/packs/scenes/sea/') && path.endsWith('fish.webp')),
        paths.some((path) => path.startsWith('/packs/math-count-01/') && path.endsWith('.webp')),
      ];
    });
  await expect.poll(savedPictures).toEqual([true, true]);

  await context.setOffline(true);
  // The browser's own cache would hide a missing picture.
  const devtools = await context.newCDPSession(page);
  await devtools.send('Network.clearBrowserCache');
  await page.goto(`/lesson/${SEA_LESSON}`);
  await expect(page.locator('[data-activity-area] img').first()).toBeVisible();
  await expect.poll(() => isShown(page, 'sea')).toBe(true);
  const brokenPictures = () =>
    page
      .locator('[data-activity-area] img')
      .evaluateAll(
        (images) => images.filter((image) => (image as HTMLImageElement).naturalWidth === 0).length,
      );
  await expect.poll(brokenPictures).toBe(0);
});

test('a phone held sideways shows the whole question and every answer', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await openLesson(page, FOREST_LESSON);
  const area = page.locator('[data-activity-area]');
  const hidden = await area.evaluate((element) => element.scrollHeight - element.clientHeight);
  expect(hidden).toBeLessThanOrEqual(1);
});
