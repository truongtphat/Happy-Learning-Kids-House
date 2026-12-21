import { expect, test } from '@playwright/test';

// Runs against the local stack (API 5080, kids 5173); see playwright.stack.config.ts.
test('parent signs up, adds a child, sees progress, sets a time limit and logs out', async ({
  page,
}) => {
  const email = `parent-${Date.now()}@example.com`;
  const password = `Pw-${Date.now()}-journey`;

  await page.goto('/parent');
  const question = await page.getByText(/What is \d+ × \d+\?/).innerText();
  const [, a, b] = question.match(/(\d+) × (\d+)/) ?? [];
  await page.getByLabel('Your answer').fill(String(Number(a) * Number(b)));
  await page.getByRole('button', { name: 'Continue' }).click();

  await page.getByRole('tab', { name: 'Create account' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create account', exact: true }).last().click();

  await expect(page.getByText('No profiles yet. Add your first child.')).toBeVisible();
  await page.getByRole('button', { name: 'Add a child' }).click();
  await page.getByLabel('Nickname').fill('Mai');
  await page.getByRole('button', { name: 'Fox' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: 'Play as Mai' })).toBeVisible();

  await page.getByRole('tab', { name: 'Progress' }).click();
  await expect(page.getByRole('heading', { name: "Mai's progress" })).toBeVisible();
  await expect(page.getByText('No lessons finished yet.')).toBeVisible();

  await page.getByRole('tab', { name: 'Settings' }).click();
  await page.getByLabel('Daily play time').selectOption({ index: 1 });
  await expect(page.getByText('Saved.')).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('tab', { name: 'Log in' })).toBeVisible();
});
