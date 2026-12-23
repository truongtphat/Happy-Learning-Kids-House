import { expect, type Page, test } from '@playwright/test';

export const REVIEWER = process.env.STAFF_EMAIL ?? 'reviewer@example.com';
export const AUTHOR = process.env.AUTHOR_EMAIL ?? 'author@example.com';

export async function signIn(page: Page, email: string): Promise<void> {
  const password = process.env.STAFF_PASSWORD;
  test.skip(!password, 'Set STAFF_PASSWORD (printed by the run-local start script).');

  await page.goto('/sign-in');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password ?? '');
  const home = page.getByRole('heading', { name: 'What needs you' });
  // The server allows five sign-ins a minute; tests that run together have to take turns.
  await expect(async () => {
    if (await home.isHidden()) await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(home).toBeVisible({ timeout: 5_000 });
  }).toPass({ intervals: [10_000], timeout: 75_000 });
}
