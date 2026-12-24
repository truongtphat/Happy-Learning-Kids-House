import { expect, type Page, test } from '@playwright/test';

import { readSeedLesson, solveActivity } from '../e2e/solve';
import { linkDevice, openPass, playMinutes, setTimeLimit, syncOnReturn } from './child-device';
import { signUpWithChild } from './sign-up';

const PIN = '493817';

test("an adult opens the child's own device, ends access and renews it with the PIN", async ({
  page: parent,
  browser,
  baseURL,
}) => {
  const password = await signUpWithChild(parent);
  await setPin(parent, password);

  await openPass(parent, password);
  const child = await linkDevice(parent, browser, baseURL);

  await child.goto('/lesson/lang-letters-01');
  for (const activity of readSeedLesson('lang-letters-01').activities) {
    await solveActivity(child, activity);
  }
  await expect(child.getByRole('heading', { name: 'You did it!' })).toBeVisible();
  // Leaves like a child does: reloading at this moment would stop the save halfway.
  await child.getByRole('button', { name: 'Back to the island' }).click();
  await expect(child.getByRole('button', { name: /Letters A to E.*3 stars/ })).toBeVisible();
  await child.goto('/map');
  await expect(child.getByRole('button', { name: 'Language, 3 stars' })).toBeVisible();

  await setTimeLimit(parent, '15');
  await playMinutes(child, 15);
  await syncOnReturn(child);
  await child.goto('/map');
  await expect(child.getByRole('heading', { name: 'See you tomorrow!' })).toBeVisible();
  await setTimeLimit(parent, '0');
  await child.goto('/');
  await syncOnReturn(child);
  await child.goto('/map');
  await expect(child.getByRole('heading', { name: 'Your world' })).toBeVisible();

  await parent.getByRole('tab', { name: 'Progress' }).click();
  await expect(parent.getByText(/of \d+ right the first time/)).toBeVisible();
  await parent.getByRole('tab', { name: 'Children' }).click();
  await parent.getByRole('button', { name: 'End access' }).click();
  await expect(parent.getByRole('button', { name: 'Open for Mai' })).toBeVisible();

  await syncOnReturn(child);
  await child.goto('/map');
  await expect(
    child.getByRole('heading', { name: 'Nunu is waiting for your grown-up' }),
  ).toBeVisible();
  await child.getByRole('button', { name: 'My grown-up is here' }).click();
  await child.getByLabel('Grown-up PIN').fill(PIN);
  const renewed = child.waitForResponse(
    (response) =>
      response.url().endsWith('/device/sync') && response.request().postDataJSON()?.renewals,
  );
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
  await child.context().close();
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
