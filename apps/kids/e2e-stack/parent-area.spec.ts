import { expect, test } from '@playwright/test';

import { signUpWithChild } from './sign-up';

// Runs against the local stack (API 5080, kids 5173); see playwright.stack.config.ts.
test('parent signs up, adds a child, sees progress, sets a time limit and logs out', async ({
  page,
}) => {
  await signUpWithChild(page);

  await page.getByRole('tab', { name: 'Progress' }).click();
  await expect(page.getByRole('heading', { name: "Mai's progress" })).toBeVisible();
  await expect(page.getByText('Lessons will show up here.')).toBeVisible();

  await page.getByRole('tab', { name: 'Settings' }).click();
  await page.getByLabel('Daily play time').selectOption({ index: 1 });
  await expect(page.getByText('Saved.')).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('tab', { name: 'Log in' })).toBeVisible();
});
