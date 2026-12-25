import { expect, type Page, test } from '@playwright/test';

import {
  drawWithMouse,
  drawWithPen,
  expectOtherPaint,
  expectReady,
  expectSamePaint,
  expectSavedPaint,
  paperOf,
  readPaint,
  startPicture,
  touch,
} from './drawing';
import { openForChild } from './open-child';

const SIZES = [
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 780, height: 375 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
  { width: 1366, height: 768 },
];
const MIN_TARGET = 56;
const MIN_PAPER = 288;

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test.skip(({ viewport }) => viewport?.width !== 1366, 'sets its own sizes');
test.use({ hasTouch: true });

test.beforeEach(({ page }) => openForChild(page));

test('undo and redo bring back exactly the same picture', async ({ page }) => {
  await startPicture(page, 'Under the sea');
  const empty = await readPaint(page);
  await drawWithMouse(page, [0.2, 0.3], [0.7, 0.4]);
  const first = await readPaint(page);
  expectOtherPaint(first, empty);
  await page.getByRole('radio', { name: 'blue', exact: true }).click();
  await drawWithMouse(page, [0.3, 0.2], [0.5, 0.8]);
  const second = await readPaint(page);

  await button(page, 'Undo').click();
  expectSamePaint(await readPaint(page), first);
  await page.keyboard.press('Control+z');
  expectSamePaint(await readPaint(page), empty);
  await expect(button(page, 'Undo')).toBeDisabled();
  await button(page, 'Do again').click();
  await button(page, 'Do again').click();
  expectSamePaint(await readPaint(page), second);
});

test('a drawing waits in the gallery, also after the page was loaded again', async ({ page }) => {
  await startPicture(page, 'Little dinosaur');
  await drawWithMouse(page, [0.2, 0.3], [0.7, 0.4]);
  const drawn = await readPaint(page);
  await button(page, 'Back').click();
  await page.getByRole('button', { name: /Little dinosaur\s+Keep coloring/ }).click();
  await expectReady(page);
  expectSavedPaint(await readPaint(page), drawn);

  await page.reload();
  await expectReady(page);
  expectSavedPaint(await readPaint(page), drawn);
});

test('looking at a picture leaves no drawing', async ({ page }) => {
  await startPicture(page, 'Space rocket');
  await button(page, 'Back').click();
  await expect(page.getByText('Your drawings will wait for you here.')).toBeVisible();
});

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('/draw');
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await startPicture(page, 'Butterfly garden');
  await drawWithMouse(page, [0.2, 0.3], [0.7, 0.4]);
  await button(page, 'Back').click();
  await expect(page.getByRole('button', { name: /Butterfly garden\s+Keep/ })).toBeVisible();
});

test('two fingers zoom and leave no mark, one finger draws', async ({ page }) => {
  await startPicture(page, 'Nunu');
  const empty = await readPaint(page);
  await touch(page, [
    [{ id: 1, at: [0.45, 0.5] }],
    [
      { id: 1, at: [0.45, 0.5] },
      { id: 2, at: [0.55, 0.5] },
    ],
    [
      { id: 1, at: [0.3, 0.5] },
      { id: 2, at: [0.7, 0.5] },
    ],
    [],
  ]);
  await expect(button(page, 'Smaller')).toBeEnabled();
  expectSamePaint(await readPaint(page), empty);

  await touch(page, [[{ id: 1, at: [0.4, 0.4] }], [{ id: 1, at: [0.6, 0.6] }], []]);
  expectOtherPaint(await readPaint(page), empty);
});

test('a hand that rests beside the pen leaves no mark', async ({ page }) => {
  await startPicture(page, 'Nunu');
  await drawWithPen(page, [0.2, 0.2], [0.4, 0.3], [0.6, 0.2]);
  const byPen = await readPaint(page);
  await touch(page, [[{ id: 1, at: [0.8, 0.8] }], [{ id: 1, at: [0.82, 0.8] }], []]);
  expectSamePaint(await readPaint(page), byPen);
});

test('the eraser takes the color away, never the printed lines', async ({ page }) => {
  await startPicture(page, 'Under the sea');
  const empty = await readPaint(page);
  await drawWithMouse(page, [0.3, 0.5], [0.5, 0.5]);
  await button(page, 'Eraser').click();
  await button(page, 'Size 5').click();
  for (let round = 0; round < 6; round++) await drawWithMouse(page, [0.25, 0.5], [0.55, 0.5]);
  expectSamePaint(await readPaint(page), empty);
  await expect(paperOf(page).locator('img')).toBeVisible();
});

test('two children on one tablet see only their own drawings', async ({ page }) => {
  await startPicture(page, 'Blank page');
  await drawWithMouse(page, [0.2, 0.3], [0.7, 0.4]);
  await button(page, 'Back').click();
  await expect(page.getByRole('button', { name: /Keep coloring/ })).toHaveCount(1);
  await openForChild(page, { childId: 'e2e-brother' });
  await page.goto('/draw');
  await expect(page.getByText('Your drawings will wait for you here.')).toBeVisible();
});

test('no picture and no stroke leaves the device', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(`${request.url()} ${request.postData() ?? ''}`);
  });
  await startPicture(page, 'Under the sea');
  await drawWithMouse(page, [0.2, 0.3], [0.7, 0.4]);
  await button(page, 'Back').click();
  await expect(page.getByRole('button', { name: /Keep coloring/ })).toBeVisible();
  await page.goto('/map');
  await page.waitForLoadState('networkidle');
  for (const request of sent) {
    expect(request).toMatch(/\/(device\/sync|metrics)/);
    expect(request.length).toBeLessThan(2_000);
    expect(request).not.toMatch(/data:|blob|stroke|picture|Under the sea/i);
  }
});

for (const language of ['en', 'vi']) {
  for (const size of SIZES) {
    test(`${language} at ${size.width}×${size.height}: nothing cut off, room for fingers`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.addInitScript((value) => {
        localStorage.setItem('dreamylearn.language', value);
      }, language);
      await page.goto('/draw');
      await page.getByRole('main').getByRole('listitem').getByRole('button').nth(1).click();
      await expect(page.locator('canvas')).toBeVisible();

      const desk = await page.getByRole('main').evaluate((main) =>
        [...main.querySelectorAll('button, label')].map((element) => {
          const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
          const name =
            element.getAttribute('aria-label') ?? element.querySelector('input')?.ariaLabel;
          const isInside = left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight;
          return { name, width, height, isInside };
        }),
      );
      expect(desk.length).toBeGreaterThan(20);
      expect(desk.filter(({ isInside }) => !isInside)).toEqual([]);
      const small = desk.filter(
        ({ width, height }) => width < MIN_TARGET - 0.1 || height < MIN_TARGET - 0.1,
      );
      expect(small).toEqual([]);
      const paper = (await page.getByRole('img').first().boundingBox())!;
      expect(paper.width).toBeGreaterThanOrEqual(MIN_PAPER);
      expect(paper.height).toBeCloseTo(paper.width, 0);
      const fits = await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight,
      );
      expect(fits).toBe(true);
    });
  }
}
