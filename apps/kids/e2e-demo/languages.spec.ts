import { expect, test } from '@playwright/test';

import { openForChild } from '../e2e/open-child';
import { readSeedLesson, solveActivity } from '../e2e/solve';
import en from '../src/locales/en.json' with { type: 'json' };
import vi from '../src/locales/vi.json' with { type: 'json' };

const LESSON_ID = 'math-count-01';
const LOOK_MS = 1_500;

test('a child switches to Vietnamese and plays a lesson', async ({ page }) => {
  await openForChild(page);
  await page.waitForTimeout(LOOK_MS);
  await page.getByRole('button', { name: en.welcome.switchLanguage }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await page.waitForTimeout(LOOK_MS);

  await page.getByRole('button', { name: vi.welcome.start, exact: true }).click();
  await page.getByRole('button', { name: new RegExp(`^${vi.islands.math},`) }).click();
  await page.waitForTimeout(LOOK_MS);
  await page.getByRole('button', { name: vi.island.play, exact: true }).click();

  for (const activity of readSeedLesson(LESSON_ID).activities) {
    await page.waitForTimeout(LOOK_MS);
    await solveActivity(page, activity, 'vi', undefined, 'vi', () => page.waitForTimeout(LOOK_MS));
  }
  await expect(page.getByRole('heading', { name: vi.completion.title })).toBeVisible();
  await page.waitForTimeout(LOOK_MS);
});
