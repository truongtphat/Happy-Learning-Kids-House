import { readFileSync } from 'node:fs';

import type { Activity, ActivityType, LessonPack } from '@dreamylearn/lesson-schema';
import { expect, type Page, test } from '@playwright/test';

import { expectNoViolations } from './axe';
import { expectFitsEveryScreen } from './lesson-layout';
import { openForChild } from './open-child';
import { solveActivity } from './solve';

type Language = 'en' | 'vi';
type Format = {
  /** Gives a wrong answer with the keyboard alone, without checking it. */
  answerWrong: (page: Page, language: Language) => Promise<void>;
  /** What the app says then. */
  help: Record<Language, string>;
};

// A math lesson follows the child's language, so both languages can be tried.
const LESSON_ID = 'math-count-01';
const WORDS = {
  en: { check: 'Check', done: 'You did it!' },
  vi: { check: 'Kiểm tra', done: 'Con làm được rồi!' },
};

const FORMATS: Partial<Record<ActivityType, Format>> = {
  'multi-choice': {
    answerWrong: (page, language) => pressTile(page, { en: 'apple', vi: 'quả táo' }[language]),
    help: { en: 'One more to find!', vi: 'Còn 1 cái nữa!' },
  },
};

// The service worker would fetch the lesson itself, past the changed one below.
test.use({ serviceWorkers: 'block' });

async function pressTile(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name, exact: true }).focus();
  await page.keyboard.press('Space');
}

/** The good examples of the lesson package: they show every size a format can have. */
function readExamples(type: string): Activity[] {
  const file = new URL(
    `../../../packages/lesson-schema/src/testing/lessons/${type}.json`,
    import.meta.url,
  );
  const { good } = JSON.parse(readFileSync(file, 'utf8')) as { good: { activity: Activity }[] };
  return good.map(({ activity }, index) => ({ ...activity, id: `a${index + 1}` }));
}

async function openLessonWith(page: Page, activities: Activity[], language: Language) {
  await page.route(`**/packs/${LESSON_ID}/v*/lesson.json`, async (route) => {
    const response = await route.fetch();
    const lesson = (await response.json()) as LessonPack;
    await route.fulfill({ response, json: { ...lesson, activities } });
  });
  await page.addInitScript(
    (value) => localStorage.setItem('dreamylearn.language', value),
    language,
  );
  await openForChild(page);
  await page.goto(`/lesson/${LESSON_ID}`);
}

for (const [type, { answerWrong, help }] of Object.entries(FORMATS)) {
  for (const language of ['en', 'vi'] as const) {
    test(`${type} in ${language}: every size on every screen, help, keyboard`, async ({
      page,
    }, testInfo) => {
      // The layout check goes through all screen sizes by itself.
      test.skip(testInfo.project.name !== 'desktop');
      const activities = readExamples(type);
      await openLessonWith(page, activities, language);
      const where = (index: number, state: string) => `${type} ${index + 1} ${language} ${state}`;

      await answerWrong(page, language);
      await page.getByRole('button', { name: WORDS[language].check, exact: true }).focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('status')).toContainText(help[language]);
      await expectFitsEveryScreen(page, where(0, 'after a wrong try'));
      await expectNoViolations(page);
      await page.reload();

      for (const [index, activity] of activities.entries()) {
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectFitsEveryScreen(page, where(index, 'new'));
        if (index === 0) await expectNoViolations(page);
        await solveActivity(
          page,
          activity,
          language,
          () => expectFitsEveryScreen(page, where(index, 'answered')),
          language,
          async () => {
            await expectFitsEveryScreen(page, where(index, 'right'));
            if (index === 0) await expectNoViolations(page);
          },
        );
      }
      await expect(page.getByRole('heading', { name: WORDS[language].done })).toBeVisible();
    });
  }
}
