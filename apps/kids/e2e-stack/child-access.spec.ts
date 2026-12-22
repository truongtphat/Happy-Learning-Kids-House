import { expect, type Page, test } from '@playwright/test';

import { readSeedLesson, solveActivity } from '../e2e/solve';
import { signUpWithChild } from './sign-up';

const PIN = '493817';
const SYNC_PENDING = 'sync-pending';

test("an adult opens the child's own device, ends access and renews it with the PIN", async ({
  page: parent,
  browser,
  baseURL,
}) => {
  const password = await signUpWithChild(parent);
  await setPin(parent, password);

  await parent.getByRole('tab', { name: 'Children' }).click();
  await parent.getByRole('button', { name: 'Open for Mai' }).click();
  await parent.getByLabel('Your account password').fill(password);
  await parent.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(parent.getByText(/^Open until/)).toBeVisible();
  await parent.getByRole('button', { name: 'Other devices' }).click();
  await parent.getByRole('button', { name: 'Add a device' }).click();
  await expect(parent.getByRole('img', { name: /QR code/ })).toBeVisible();
  const code = await parent.getByText(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/).innerText();

  const childContext = await browser.newContext({ baseURL });
  const child = await childContext.newPage();
  await child.goto(`/open#${code.replace('-', '')}`);
  await expect(child).toHaveURL('/open');
  await child.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(child.getByRole('heading', { name: 'Your world' })).toBeVisible();

  await child.goto('/lesson/lang-letters-01');
  for (const activity of readSeedLesson('lang-letters-01').activities) {
    await solveActivity(child, activity);
  }
  await expect(child.getByRole('heading', { name: 'You did it!' })).toBeVisible();
  await child.goto('/map');
  await expect(child.getByRole('button', { name: 'Language, 3 stars' })).toBeVisible();

  await setTimeLimit(parent, '15');
  await playForToday(child, 15);
  await syncOnReturn(child);
  await child.goto('/map');
  await expect(child.getByRole('heading', { name: 'See you tomorrow!' })).toBeVisible();
  await setTimeLimit(parent, '0');
  await child.goto('/');
  await syncOnReturn(child);
  await child.goto('/map');
  await expect(child.getByRole('heading', { name: 'Your world' })).toBeVisible();

  await parent.getByRole('tab', { name: 'Progress' }).click();
  await expect(parent.getByText('No lessons finished yet.')).toBeHidden();
  await parent.getByRole('tab', { name: 'Children' }).click();
  await parent.getByRole('button', { name: 'End access' }).click();
  await expect(parent.getByRole('button', { name: 'Open for Mai' })).toBeVisible();

  await syncOnReturn(child);
  // A renewal during a running sync is only sent by the next one, so let the map's own sync finish.
  await untilSyncSaved(child, () => child.goto('/map'));
  await expect(
    child.getByRole('heading', { name: 'Nunu is waiting for your grown-up' }),
  ).toBeVisible();
  await child.getByRole('button', { name: 'My grown-up is here' }).click();
  await child.getByLabel('Grown-up PIN').fill(PIN);
  const renewed = child.waitForResponse('**/device/sync');
  await child.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(child.getByRole('button', { name: 'Language, 3 stars' })).toBeVisible();
  await renewed;

  await parent.getByRole('tab', { name: 'Progress' }).click();
  await parent.getByRole('tab', { name: 'Children' }).click();
  await expect(parent.getByText(/Renewed on your child's device/)).toBeVisible();
  await parent.getByRole('button', { name: 'Other devices' }).click();
  await parent.getByRole('button', { name: 'Disconnect' }).click();
  await expect(parent.getByRole('list', { name: 'Connected devices' })).toBeHidden();

  await syncOnReturn(child);
  await child.goto('/map');
  await expect(child.getByRole('heading', { name: 'Try a lesson' })).toBeVisible();
  await childContext.close();
});

async function setPin(page: Page, password: string): Promise<void> {
  await page.getByRole('tab', { name: 'Settings' }).click();
  await page.getByLabel('Choose 6 digits').fill(PIN);
  await page
    .getByRole('region', { name: 'Grown-up PIN' })
    .getByLabel('Your account password')
    .fill(password);
  await page.getByRole('button', { name: 'Save PIN' }).click();
  await expect(page.getByText(/^PIN saved/)).toBeVisible();
}

async function setTimeLimit(page: Page, minutes: string): Promise<void> {
  await page.getByRole('tab', { name: 'Settings' }).click();
  const saved = page.waitForResponse('**/time-limit');
  await page.getByLabel('Daily play time').selectOption(minutes);
  await saved;
  await expect(page.getByText('Saved.')).toBeVisible();
}

// Pretends the child has already played this long, as the play counter stores it.
async function playForToday(page: Page, minutes: number): Promise<void> {
  await page.evaluate((played) => {
    const key = Object.keys(localStorage).find((name) => name.startsWith('dreamylearn.dailyPlay.'));
    const childId = Object.keys(localStorage)
      .find((name) => name.startsWith('dreamylearn.timeLimit.'))!
      .split('.')
      .pop();
    const date = new Intl.DateTimeFormat('en-CA').format(new Date());
    localStorage.setItem(
      key ?? `dreamylearn.dailyPlay.${childId}`,
      JSON.stringify({ date, seconds: played * 60 }),
    );
  }, minutes);
}

async function syncOnReturn(page: Page): Promise<void> {
  await untilSyncSaved(page, () => page.reload());
}

// The app writes or removes the time limit last, so once the marker is gone the reply is saved.
async function untilSyncSaved(page: Page, action: () => Promise<unknown>): Promise<void> {
  const limitKey = await page.evaluate((marker) => {
    const key = Object.keys(localStorage).find((name) =>
      name.startsWith('dreamylearn.timeLimit.'),
    )!;
    localStorage.setItem(key, marker);
    return key;
  }, SYNC_PENDING);
  const synced = page.waitForResponse('**/device/sync');
  await action();
  await synced;
  await expect
    .poll(() => page.evaluate((key) => localStorage.getItem(key), limitKey))
    .not.toBe(SYNC_PENDING);
}
