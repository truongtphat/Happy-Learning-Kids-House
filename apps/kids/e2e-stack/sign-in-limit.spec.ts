import { expect, test } from '@playwright/test';

import { passGrownUpQuestion } from './sign-up';

const FREE_MISSES = 5;

test('guessing a password is stopped after five misses', async ({ page }) => {
  await page.goto('/parent');
  await passGrownUpQuestion(page);
  await page.getByLabel('Email').fill(`nobody-${crypto.randomUUID()}@example.com`);
  await page.getByLabel('Password').fill('a-wrong-password');
  const logIn = page.getByRole('button', { name: 'Log in', exact: true }).last();

  for (let miss = 1; miss <= FREE_MISSES + 1; miss++) {
    const answer = page.waitForResponse('**/auth/login');
    await logIn.click();
    expect((await answer).status()).toBe(miss > FREE_MISSES ? 429 : 401);
  }
  await expect(page.getByText(/^Too many/)).toBeVisible();
});
