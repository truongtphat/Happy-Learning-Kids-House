import { expect, test } from '@playwright/test';

const staffEmail = process.env.STAFF_EMAIL ?? 'reviewer@example.com';
const staffPassword = process.env.STAFF_PASSWORD;

test('staff signs in, browses lessons, opens the editor and the other screens, signs out', async ({
  page,
}, testInfo) => {
  test.skip(!staffPassword, 'Set STAFF_PASSWORD (printed by the run-local start script).');

  await page.goto('/sign-in');
  await page.getByLabel('Email').fill(staffEmail);
  await page.getByLabel('Password').fill(staffPassword ?? '');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await page.getByRole('link', { name: 'Lessons' }).first().click();
  await expect(page.getByRole('heading', { name: 'Lessons' })).toBeVisible();
  // Each project drafts a different lesson so the two runs never collide.
  await page
    .locator('tbody a')
    .nth(testInfo.project.name === 'phone' ? 1 : 0)
    .click();
  await expect(page.getByRole('link', { name: 'Back to lessons' })).toBeVisible();

  await page.getByRole('button', { name: 'New draft' }).click();
  await expect(page.getByRole('heading', { name: 'Activities' })).toBeVisible();
  await page.getByRole('button', { name: 'Advanced JSON' }).click();
  await expect(page.getByLabel('Lesson content (JSON)')).toBeVisible();
  await page.getByRole('button', { name: 'Form view' }).click();

  await page.getByRole('link', { name: 'Voices' }).click();
  await expect(page.getByRole('heading', { name: 'Voices' })).toBeVisible();
  await page.getByRole('link', { name: 'Media library' }).click();
  await expect(page.getByRole('heading', { name: 'Media library' })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible();
});
