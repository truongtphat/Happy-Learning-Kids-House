import type { ActivityType } from '@dreamylearn/lesson-schema';
import { expect, type Page, test } from '@playwright/test';

import { expectNoViolations } from './axe';
import { type Language, openLessonWith, readExamples } from './example-lesson';
import { expectFitsEveryScreen } from './lesson-layout';
import { isOwnWords, solveActivity } from './solve';

type Format = {
  /** Gives a wrong answer with the keyboard alone, without checking it. */
  answerWrong: (page: Page, language: Language) => Promise<void>;
  /** What the app says then. */
  help: Record<Language, string>;
};

const WORDS = {
  en: { check: 'Check', done: 'You did it!' },
  vi: { check: 'Kiểm tra', done: 'Con làm được rồi!' },
};

const FORMATS: Partial<Record<ActivityType, Format>> = {
  'multi-choice': {
    answerWrong: (page, language) => pressTile(page, { en: 'apple', vi: 'quả táo' }[language]),
    help: { en: 'One more to find!', vi: 'Còn 1 cái nữa!' },
  },
  'sort-groups': {
    answerWrong: async (page, language) => {
      const [names, group] = {
        en: [['cat', 'bread', 'egg', 'bird'], 'Food'] as const,
        vi: [['mèo', 'bánh mì', 'trứng', 'chim'], 'Đồ ăn'] as const,
      }[language];
      for (const name of names) {
        await pressTile(page, name);
        await pressTile(page, group);
      }
    },
    help: {
      en: 'Look at the marked ones again.',
      vi: 'Con xem lại cái được đánh dấu nhé.',
    },
  },
  'fill-blank': {
    answerWrong: async (page, language) => {
      const { wrong, right, empty } = {
        en: { wrong: 'lamp', right: 'fish', empty: 'Empty place' },
        vi: { wrong: 'Đèn', right: 'Cá', empty: 'Chỗ trống' },
      }[language];
      for (const [index, name] of [wrong, right].entries()) {
        await pressTile(page, name);
        await page.locator(`[data-target-id="b${index + 1}"]`).focus();
        await expect(page.locator(':focus')).toHaveAccessibleName(empty);
        await page.keyboard.press('Space');
      }
    },
    help: {
      en: 'Look at the marked ones again.',
      vi: 'Con xem lại cái được đánh dấu nhé.',
    },
  },
  'short-answer': {
    answerWrong: async (page, language) => {
      await page.getByRole('textbox').focus();
      await page.keyboard.type({ en: 'cat', vi: 'ca' }[language]);
    },
    help: { en: 'Try again', vi: 'Gần đúng rồi! Con xem lại dấu nhé.' },
  },
};

// A lesson needs one question that counts, so own words are followed by this one.
const COUNTED = { ...readExamples('tap-choice')[0]!, id: 'counted' };

// The service worker would fetch the lesson itself, past the changed one.
test.use({ serviceWorkers: 'block' });

async function pressTile(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name, exact: true }).focus();
  await page.keyboard.press('Space');
}

// The layout check goes through all screen sizes by itself.
test.skip(({ viewport }) => viewport?.width !== 1366, 'runs once, on the computer');
test.describe.configure({ mode: 'parallel' });

for (const [type, { answerWrong, help }] of Object.entries(FORMATS)) {
  const examples = readExamples(type);
  for (const language of ['en', 'vi'] as const) {
    test(`${type} in ${language} helps after a wrong try, with the keyboard alone`, async ({
      page,
    }) => {
      await openLessonWith(page, examples.slice(0, 1), language);
      await answerWrong(page, language);
      await page.getByRole('button', { name: WORDS[language].check, exact: true }).focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('status')).toContainText(help[language]);
      await expectFitsEveryScreen(page, `${type} ${language} after a wrong try`);
      await expectNoViolations(page);
    });

    for (const [index, activity] of examples.entries()) {
      test(`${type} ${index + 1} in ${language} fits every screen and can be solved`, async ({
        page,
      }) => {
        const checkLayout = (state: string) =>
          expectFitsEveryScreen(page, `${type} ${index + 1} ${language} ${state}`);
        const activities = isOwnWords(activity) ? [activity, COUNTED] : [activity];
        await openLessonWith(page, activities, language);
        await checkLayout('new');
        await expectNoViolations(page);
        await solveActivity(
          page,
          activity,
          language,
          () => checkLayout('answered'),
          language,
          async () => {
            await checkLayout('right');
            await expectNoViolations(page);
          },
        );
        for (const more of activities.slice(1)) await solveActivity(page, more, language);
        await expect(page.getByRole('heading', { name: WORDS[language].done })).toBeVisible();
      });
    }
  }
}
