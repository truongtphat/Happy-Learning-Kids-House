import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { expectFitsEveryScreen } from './lesson-layout';
import { openForChild } from './open-child';
import { lessonLanguage, readSeedLesson, solveActivity, textIn } from './solve';

type Language = 'en' | 'vi';

const LANGUAGES: readonly Language[] = ['en', 'vi'];
const COMPLETION_HEADINGS: Record<Language, string> = {
  en: 'You did it!',
  vi: 'Con làm được rồi!',
};
const LANGUAGE_STORAGE_KEY = 'dreamylearn.language';

interface CatalogLesson {
  lessonId: string;
}

interface CatalogLevel {
  lessons: CatalogLesson[];
}

interface CatalogIsland {
  status: string;
  levels: CatalogLevel[];
}

interface Catalog {
  islands: CatalogIsland[];
}

function readLiveLessonIds(): string[] {
  const json = readFileSync(new URL('../../../content/catalog.json', import.meta.url), 'utf8');
  const catalog = JSON.parse(json) as Catalog;
  return catalog.islands
    .filter((island) => island.status === 'live')
    .flatMap((island) => island.levels.flatMap((level) => level.lessons))
    .map((lesson) => lesson.lessonId);
}

test.describe('every catalog lesson', () => {
  // The lessons do not depend on each other; one at a time takes several minutes.
  test.describe.configure({ mode: 'parallel' });

  for (const lessonId of readLiveLessonIds()) {
    for (const language of LANGUAGES) {
      test(`${lessonId} completes in ${language}`, async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'desktop');

        // A local .env can name an API that is not running; the lessons must not need one.
        await page
          .context()
          .route('**/metrics', (route) =>
            route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*' } }),
          );

        const consoleErrors: string[] = [];
        page.on('console', (message) => {
          if (message.type() === 'error') {
            consoleErrors.push(`${message.text()} ${message.location().url}`);
          }
        });
        page.on('response', (response) => {
          if (response.status() >= 400)
            consoleErrors.push(`${response.status()} ${response.url()}`);
        });

        await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
          LANGUAGE_STORAGE_KEY,
          language,
        ] as const);
        await openForChild(page);
        await page.goto(`/lesson/${lessonId}`);

        const lesson = readSeedLesson(lessonId);
        const asked = lessonLanguage(lesson, language);
        for (const activity of lesson.activities) {
          await expect(page.getByRole('heading', { level: 1 })).toHaveText(
            textIn(activity.prompt, asked),
          );
          const checkLayout = () => expectFitsEveryScreen(page, `${lessonId} ${activity.id}`);
          await checkLayout();
          await solveActivity(page, activity, language, checkLayout, asked);
        }

        await expect(
          page.getByRole('heading', { name: COMPLETION_HEADINGS[language] }),
        ).toBeVisible();
        expect(consoleErrors).toEqual([]);
      });
    }
  }
});
