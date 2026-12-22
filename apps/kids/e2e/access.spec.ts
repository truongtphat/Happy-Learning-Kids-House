import { expect, type Page, test } from '@playwright/test';

import { openForChild } from './open-child';
import { readSeedLesson, solveActivity } from './solve';

const PIN = '493817';
// The PIN above, hashed as the API does it but with fewer rounds.
const PIN_HASH =
  'pbkdf2-sha256$1000$MDEyMzQ1Njc4OWFiY2RlZg==$3BlO9bDf6ett/AP3hWl17hF7MtZMnoQajntjCTip4rQ=';

test('without an account only the demo lessons open', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Try a lesson' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(2);

  await page.goto('/lesson/lang-letters-02');
  await expect(page.getByRole('heading', { name: 'Try a lesson' })).toBeVisible();

  await page.getByRole('button', { name: 'Letters A to E' }).click();
  for (const activity of readSeedLesson('lang-letters-01').activities) {
    await solveActivity(page, activity);
  }
  await expect(page.getByRole('heading', { name: 'You did it!' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to the island', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Try a lesson' })).toBeVisible();
});

test('an ended pass waits for a grown-up, who renews offline with the PIN', async ({
  page,
  context,
}) => {
  await openForChild(page, { daysLeft: -1, pinHash: PIN_HASH });
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.goto('/map');
  await expect(
    page.getByRole('heading', { name: 'Nunu is waiting for your grown-up' }),
  ).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'My grown-up is here' }).click();
  await page.getByLabel('Grown-up PIN').fill('000001');
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('That PIN is not right.');

  await page.getByLabel('Grown-up PIN').fill(PIN);
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your world' })).toBeVisible();
});

test('a lesson that has started can be finished after the pass ends', async ({ page }) => {
  await openForChild(page);
  await page.goto('/lesson/lang-letters-01');
  const { activities } = readSeedLesson('lang-letters-01');
  await solveActivity(page, activities[0]!);

  await letThePassEnd(page);
  for (const activity of activities.slice(1)) await solveActivity(page, activity);
  await expect(page.getByRole('heading', { name: 'You did it!' })).toBeVisible();

  await page.getByRole('button', { name: 'Back to the island', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Nunu is waiting for your grown-up' }),
  ).toBeVisible();
});

// Only the clock moves, so nothing on the open page is touched.
async function letThePassEnd(page: Page): Promise<void> {
  await page.context().unroute('**/device/sync');
  await page.context().route('**/device/sync', (route) => route.abort());
  await page.clock.setFixedTime(new Date(Date.now() + 31 * 86_400_000));
}
