import { expect, type Route, test } from '@playwright/test';

import { passGrownUpQuestion, signUpWithChild } from './sign-up';

// Both tabs hold the same cookie, and the server swaps it for a new one only once.
test('a parent stays signed in when two tabs open at the same moment', async ({
  page,
  context,
}) => {
  await signUpWithChild(page);
  const secondTab = await context.newPage();
  await page.goto('/map');

  const waiting: Route[] = [];
  const answers: number[] = [];
  context.on('response', (response) => {
    if (response.url().endsWith('/auth/refresh')) answers.push(response.status());
  });
  await context.route('**/auth/refresh', async (route) => {
    if (route.request().method() !== 'POST' || waiting.length === 2) return route.continue();
    waiting.push(route);
    if (waiting.length === 2) await Promise.all(waiting.map((held) => held.continue()));
  });

  for (const tab of [page, secondTab]) {
    await tab.goto('/parent');
    await passGrownUpQuestion(tab);
  }

  for (const tab of [page, secondTab])
    await expect(tab.getByRole('button', { name: 'Open for Mai' })).toBeVisible();
  expect(answers.filter((status) => status === 401)).toHaveLength(1);

  await page.reload();
  await passGrownUpQuestion(page);
  await expect(page.getByRole('button', { name: 'Open for Mai' })).toBeVisible();
});
