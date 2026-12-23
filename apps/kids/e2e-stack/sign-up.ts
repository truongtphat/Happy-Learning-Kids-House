import { expect, type Page } from '@playwright/test';

/** Answers the question for grown-ups in front of the parent area. */
export async function passGrownUpQuestion(page: Page): Promise<void> {
  const question = await page.getByText(/What is \d+ × \d+\?/).innerText();
  const [, a, b] = question.match(/(\d+) × (\d+)/) ?? [];
  await page.getByLabel('Your answer').fill(String(Number(a) * Number(b)));
  await page.getByRole('button', { name: 'Continue' }).click();
}

/** Creates a parent account with the child "Mai" and returns its password. */
export async function signUpWithChild(page: Page): Promise<string> {
  const email = `parent-${crypto.randomUUID()}@example.com`;
  const password = `Pw-${Date.now()}-journey`;

  await page.goto('/parent');
  await passGrownUpQuestion(page);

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
  await expect(page.getByRole('button', { name: 'Open for Mai' })).toBeVisible();
  return password;
}
