import type { Catalog, PackManifest } from '@dreamylearn/lesson-schema';
import { expect, test } from '@playwright/test';

import { openForChild } from './open-child';
import { readSeedLesson, solveActivity } from './solve';

const LESSON_ID = 'lang-letters-01';
const FRENCH_LEVEL = {
  id: 'french-1',
  contentLanguage: 'fr',
  title: { en: 'French letters' },
  lessons: [{ lessonId: 'french-letters-01', version: 1, title: { en: 'Bonjour' } }],
};
const FRENCH_SOUND = { path: 'fr.webm', bytes: 1, kind: 'audio', lang: 'fr', voiceId: 'chloe' };

// The service worker would fetch the files itself, past the changed answers below.
test.use({ serviceWorkers: 'block' });

test('an app that does not know a language opens everything else', async ({ page }) => {
  const changed = { catalogs: 0, manifests: 0 };
  await page.route('**/packs/catalog.json', async (route) => {
    const response = await route.fetch();
    const catalog = (await response.json()) as Catalog;
    catalog.islands
      .find(({ id }) => id === 'language')
      ?.levels.push(FRENCH_LEVEL as unknown as Catalog['islands'][number]['levels'][number]);
    changed.catalogs += 1;
    await route.fulfill({ response, json: catalog });
  });
  await page.route('**/packs/*/v*/manifest.json', async (route) => {
    const response = await route.fetch();
    const manifest = (await response.json()) as PackManifest;
    changed.manifests += 1;
    await route.fulfill({
      response,
      json: { ...manifest, files: [...manifest.files, FRENCH_SOUND] },
    });
  });
  await openForChild(page);

  await page.goto('/map');
  await page.getByRole('button', { name: 'Language, 0 stars', exact: true }).click();
  await expect(page.getByText('Letters A to E').first()).toBeVisible();
  await expect(page.getByText(/French|Bonjour/)).toHaveCount(0);
  await expect.poll(() => changed.manifests).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  for (const activity of readSeedLesson(LESSON_ID).activities) {
    await solveActivity(page, activity);
  }
  await expect(page.getByRole('heading', { name: 'You did it!' })).toBeVisible();
  expect(changed.catalogs).toBeGreaterThan(0);
});
