import { expect, type Page, test } from '@playwright/test';

import { openForChild } from './open-child';
import { readSeedLesson, solveActivity } from './solve';

const LESSON_ID = 'lang-letters-01';

test('completes a lesson and keeps the stars after a reload', async ({ page }) => {
  await openForChild(page);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.getByRole('button', { name: 'Language, 0 stars', exact: true }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();

  for (const activity of readSeedLesson(LESSON_ID).activities) {
    await solveActivity(page, activity);
  }

  await expect(page.getByRole('heading', { name: 'You did it!' })).toBeVisible();
  await expect(page.getByText('3 of 3 stars')).toBeVisible();
  await page.getByRole('button', { name: 'Back to the island', exact: true }).click();
  await expect(
    page.getByRole('button', { name: '1. Letters A to E, 3 of 3 stars', exact: true }),
  ).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole('button', { name: '1. Letters A to E, 3 of 3 stars', exact: true }),
  ).toBeVisible();
});

test('plays a prefetched lesson offline', async ({ page, context }) => {
  await openForChild(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });

  await page.goto('/island/language');
  await expect
    .poll(() =>
      page.evaluate(async () =>
        Boolean(
          await (await caches.open('dl-packs-v1')).match('/packs/lang-letters-01/v1/lesson.json'),
        ),
      ),
    )
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Play', exact: true }).click();

  for (const activity of readSeedLesson(LESSON_ID).activities) {
    await solveActivity(page, activity);
  }

  await expect(page.getByRole('heading', { name: 'You did it!' })).toBeVisible();
});

test('switches to Vietnamese', async ({ page }) => {
  await openForChild(page);
  await page.getByRole('button', { name: 'Tiếng Việt', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Xin chào, nhà thám hiểm!' })).toBeVisible();
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Thế giới của con' })).toBeVisible();
  await page.getByRole('button', { name: 'Ngôn ngữ, 0 ngôi sao', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ngôn ngữ' })).toBeVisible();
  await page.getByRole('button', { name: 'Chơi', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tap the letter you hear' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Kiểm tra', exact: true })).toBeVisible();
});

test('no page has horizontal overflow', async ({ page }) => {
  const withoutAccount = ['/try', '/open'];
  const withChild = ['/', '/map', '/island/language', `/lesson/${LESSON_ID}`];
  const afterThePass = ['/waiting', '/renew'];

  await expectNoOverflow(page, withoutAccount);
  await openForChild(page);
  await expectNoOverflow(page, withChild);
  await openForChild(page, { daysLeft: -1, pinHash: 'any' });
  await expectNoOverflow(page, afterThePass);
});

async function expectNoOverflow(page: Page, paths: string[]): Promise<void> {
  for (const path of paths) {
    await page.goto(path);
    await expect(page).toHaveURL(path);
    await page.waitForLoadState('networkidle');
    const fits = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(fits, `horizontal overflow on ${path}`).toBe(true);
  }
}
