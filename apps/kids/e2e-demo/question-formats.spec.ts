import type { Activity, ActivityType } from '@dreamylearn/lesson-schema';
import { expect, test } from '@playwright/test';

import { openLessonWith, readExamples } from '../e2e/example-lesson';
import { solveActivity } from '../e2e/solve';
import en from '../src/locales/en.json' with { type: 'json' };
import vi from '../src/locales/vi.json' with { type: 'json' };

const LOOK_MS = 1_500;
const TEXTS = { en, vi };

// The service worker would fetch the lesson itself, past the changed one.
test.use({ serviceWorkers: 'block' });

function example(type: ActivityType, fits: (activity: Activity) => boolean = () => true): Activity {
  return readExamples(type).find(fits)!;
}

const NEW_FORMATS = [
  example('multi-choice'),
  example('sort-groups'),
  example('fill-blank', (activity) => activity.type === 'fill-blank' && activity.input === 'words'),
  example(
    'fill-blank',
    (activity) => activity.type === 'fill-blank' && activity.input === 'number',
  ),
  example('short-answer'),
  example('short-answer', (activity) => activity.type === 'short-answer' && !activity.accepted),
].map((activity, index) => ({ ...activity, id: `a${index + 1}` }));

for (const language of ['en', 'vi'] as const) {
  test(`new question formats ${language}`, async ({ page }) => {
    await openLessonWith(page, NEW_FORMATS, language);
    for (const activity of NEW_FORMATS) {
      await page.waitForTimeout(LOOK_MS);
      await solveActivity(
        page,
        activity,
        language,
        () => page.waitForTimeout(LOOK_MS),
        language,
        () => page.waitForTimeout(LOOK_MS),
      );
    }
    const done = page.getByRole('heading', { name: TEXTS[language].completion.title });
    await expect(done).toBeVisible();
    await page.waitForTimeout(LOOK_MS);
  });
}
