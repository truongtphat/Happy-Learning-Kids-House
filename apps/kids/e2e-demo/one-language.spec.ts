import { expect, test } from '@playwright/test';

import { openForChild } from '../e2e/open-child';
import { readSeedLesson, solveActivity } from '../e2e/solve';
import en from '../src/locales/en.json' with { type: 'json' };
import vi from '../src/locales/vi.json' with { type: 'json' };

const LOOK_MS = 1_500;
const CASES = [
  { child: 'vi', texts: vi, lessonId: 'lang-words-02', taught: 'en', path: undefined },
  { child: 'en', texts: en, lessonId: 'viet-letters-01', taught: 'vi', path: 'Tiếng Việt' },
] as const;

for (const { child, texts, lessonId, taught, path } of CASES) {
  test(`a child using ${child} plays a lesson that teaches ${taught}`, async ({ page }) => {
    await page.addInitScript(
      (language) => localStorage.setItem('dreamylearn.language', language),
      child,
    );
    await openForChild(page);
    await page.goto('/island/language');
    if (path) await page.getByRole('button', { name: path, exact: true }).click();
    await page.waitForTimeout(LOOK_MS);
    await page.goto(`/lesson/${lessonId}`);

    for (const activity of readSeedLesson(lessonId).activities) {
      await page.waitForTimeout(LOOK_MS);
      await solveActivity(page, activity, child, undefined, taught, () =>
        page.waitForTimeout(LOOK_MS),
      );
    }
    await expect(page.getByRole('heading', { name: texts.completion.title })).toBeVisible();
    await page.waitForTimeout(LOOK_MS);
  });
}
