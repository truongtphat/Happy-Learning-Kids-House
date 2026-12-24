import type { LessonPack } from '@dreamylearn/lesson-schema';
import { expect, test } from '@playwright/test';

import { openForChild } from './open-child';
import { readSeedLesson, solveActivity } from './solve';

const NEWER_LESSON = 'lang-letters-01';
const NEXT_LESSON = 'lang-letters-02';

// The service worker would fetch the files itself, past the changed answer below.
test.use({ serviceWorkers: 'block' });

test('an app that is too old for a lesson says so and plays the others', async ({ page }) => {
  const recorded: string[] = [];
  await page.route(`**/packs/${NEWER_LESSON}/v*/lesson.json`, async (route) => {
    const response = await route.fetch();
    const lesson = (await response.json()) as LessonPack;
    const [first, ...others] = lesson.activities;
    const activities = [{ ...first, type: 'future-format' }, ...others];
    await route.fulfill({ response, json: { ...lesson, activities } });
  });
  await openForChild(page);
  page.on('request', (request) => {
    if (request.url().endsWith('/device/sync')) recorded.push(request.postData() ?? '');
  });

  await page.goto('/island/language');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  const message = page.getByRole('heading', { name: 'This lesson needs the newest app.' });
  await expect(message).toBeVisible();

  await page.context().setOffline(true);
  await expect(page.getByRole('button', { name: 'Update' })).toHaveCount(0);
  await page.context().setOffline(false);
  await expect(page.getByRole('button', { name: 'Update' })).toBeVisible();

  await page.getByRole('button', { name: 'Back to the map' }).click();
  await page.getByRole('button', { name: 'Language, 0 stars', exact: true }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/lesson/${NEXT_LESSON}$`));
  for (const activity of readSeedLesson(NEXT_LESSON).activities) {
    await solveActivity(page, activity);
  }
  await expect(page.getByRole('heading', { name: 'You did it!' })).toBeVisible();
  expect(recorded.filter((body) => body.includes(NEWER_LESSON))).toEqual([]);

  await page.goto(`/lesson/${NEWER_LESSON}`);
  await page.getByRole('button', { name: 'Update' }).click();
  // No newer app is there yet, so the new start leads to the same message.
  await expect(page.getByRole('button', { name: 'Update' })).toBeEnabled();
  await expect(message).toBeVisible();
});
