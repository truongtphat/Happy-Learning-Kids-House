import { readFileSync } from 'node:fs';

import type { Activity, ItemLabel, LessonPack } from '@dreamylearn/lesson-schema';
import { expect, type Page } from '@playwright/test';

function labelText(label: ItemLabel, language: 'en' | 'vi'): string {
  return typeof label === 'string' ? label : (label[language] ?? label.en);
}

/** Both languages are required in a lesson; the type allows a missing one. */
export function textIn(text: { en: string; vi?: string }, language: 'en' | 'vi'): string {
  const value = text[language];
  if (!value) throw new Error(`No ${language} text for "${text.en}"`);
  return value;
}

export function readSeedLesson(lessonId: string): LessonPack {
  const json = readFileSync(
    new URL(`../../../content/seed/${lessonId}/lesson.json`, import.meta.url),
    'utf8',
  );
  return JSON.parse(json) as LessonPack;
}

/** A language lesson is all in the language it teaches; any other follows the child. */
export function lessonLanguage(lesson: LessonPack, childLanguage: 'en' | 'vi'): 'en' | 'vi' {
  return lesson.contentLanguage ?? (lesson.island === 'language' ? 'en' : childLanguage);
}

export async function solveActivity(
  page: Page,
  activity: Activity,
  language: 'en' | 'vi' = 'en',
  beforeCheck: () => Promise<void> = async () => undefined,
  /** The language of the question and answers, when the lesson teaches a fixed one. */
  answerLanguage: 'en' | 'vi' = language,
  beforeNext: () => Promise<void> = async () => undefined,
): Promise<void> {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  switch (activity.type) {
    case 'tap-choice':
    case 'listen-and-pick': {
      const correct = activity.choices.find((choice) => choice.correct);
      await button(labelText(correct!.label, answerLanguage)).click();
      break;
    }
    case 'count-objects':
      await button(String(activity.count)).click();
      break;
    case 'sequence':
      for (const item of activity.items)
        await button(labelText(item.label, answerLanguage)).click();
      break;
    case 'drag-match':
      for (const pair of activity.pairs) {
        await page.locator(`[data-item-id="${pair.id}"]`).click();
        await page.locator(`[data-target-id="${pair.id}"]`).click();
      }
      break;
  }
  await beforeCheck();
  await button(language === 'vi' ? 'Kiểm tra' : 'Check').click();
  await beforeNext();
  await button(language === 'vi' ? 'Tiếp theo' : 'Next').click();
}

/** Answers right and stops there, before Next. */
export async function answerRight(
  page: Page,
  lessonId: string,
  beforeCheck: () => Promise<void> = async () => undefined,
): Promise<void> {
  const stop = new Error('answered');
  const answered = solveActivity(page, readSeedLesson(lessonId).activities[0]!, 'en', async () => {
    await beforeCheck();
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible();
    throw stop;
  });
  await expect(answered).rejects.toBe(stop);
}
