import { readFileSync } from 'node:fs';

import type { Activity, LessonPack } from '@dreamylearn/lesson-schema';
import type { Page } from '@playwright/test';

import { openForChild } from './open-child';

export type Language = 'en' | 'vi';

// A math lesson follows the child's language, so both languages can be tried.
const LESSON_ID = 'math-count-01';

/** The good examples of the lesson package: they show every size a format can have. */
export function readExamples(type: string): Activity[] {
  const file = new URL(
    `../../../packages/lesson-schema/src/testing/lessons/${type}.json`,
    import.meta.url,
  );
  const { good } = JSON.parse(readFileSync(file, 'utf8')) as { good: { activity: Activity }[] };
  return good.map(({ activity }, index) => ({ ...activity, id: `a${index + 1}` }));
}

/** Opens a lesson with these questions. The test must block service workers. */
export async function openLessonWith(page: Page, activities: Activity[], language: Language) {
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
