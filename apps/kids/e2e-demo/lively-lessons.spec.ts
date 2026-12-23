import { expect, type Page, test } from '@playwright/test';

import { openForChild } from '../e2e/open-child';
import { readSeedLesson, solveActivity } from '../e2e/solve';

type Language = 'en' | 'vi';

const TEXT = {
  en: { check: 'Check', done: 'You did it!' },
  vi: { check: 'Kiểm tra', done: 'Con làm được rồi!' },
} as const;
const THINKING_MS = 1_200;
const CELEBRATION_MS = 4_000;
const SHORT_LOOK_MS = 2_200;

async function open(page: Page, lessonId: string, language: Language): Promise<void> {
  await page.addInitScript((value) => {
    localStorage.setItem('dreamylearn.language', value);
  }, language);
  await openForChild(page);
  await page.goto(`/lesson/${lessonId}`);
  await expect(page.locator('[data-friend]').first()).toBeAttached();
  await page.waitForLoadState('networkidle');
}

/** A wrong answer first, to see how Nunu cheers the child on. */
async function answerWrong(page: Page, language: Language): Promise<void> {
  await page.locator('[data-activity-area] button').last().click();
  await page.getByRole('button', { name: TEXT[language].check, exact: true }).click();
  await page.waitForTimeout(SHORT_LOOK_MS);
}

for (const [lessonId, scene] of [
  ['lang-letters-01', 'forest'],
  ['math-count-01', 'sea'],
] as const) {
  for (const language of ['en', 'vi'] as const) {
    test(`${scene} ${language}`, async ({ page }) => {
      await open(page, lessonId, language);
      const { activities, contentLanguage } = readSeedLesson(lessonId);
      for (const [index, activity] of activities.entries()) {
        await page.waitForTimeout(THINKING_MS);
        if (index === 0) await answerWrong(page, language);
        await solveActivity(page, activity, language, undefined, contentLanguage ?? language, () =>
          page.waitForTimeout(index < 2 ? CELEBRATION_MS : SHORT_LOOK_MS),
        );
      }
      await expect(page.getByRole('heading', { name: TEXT[language].done })).toBeVisible();
      await page.waitForTimeout(SHORT_LOOK_MS);
    });
  }
}

test('reduced motion en', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'math-count-01', 'en');
  await page.waitForTimeout(THINKING_MS);
  await solveActivity(
    page,
    readSeedLesson('math-count-01').activities[0]!,
    'en',
    undefined,
    'en',
    () => page.waitForTimeout(SHORT_LOOK_MS),
  );
});
