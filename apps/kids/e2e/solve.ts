import { readFileSync } from 'node:fs';

import type {
  Activity,
  ActivityOf,
  ActivityType,
  Catalog,
  Choice,
  ItemLabel,
  LessonPack,
} from '@dreamylearn/lesson-schema';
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

/** The version in the catalog, which is part of the address of the lesson's files. */
export function readLessonVersion(lessonId: string): number {
  const file = new URL('../../../content/catalog.json', import.meta.url);
  const { islands } = JSON.parse(readFileSync(file, 'utf8')) as Catalog;
  const lessons = islands.flatMap(({ levels }) => levels.flatMap((level) => level.lessons));
  return lessons.find((lesson) => lesson.lessonId === lessonId)!.version;
}

/** A language lesson is all in the language it teaches; any other follows the child. */
export function lessonLanguage(lesson: LessonPack, childLanguage: 'en' | 'vi'): 'en' | 'vi' {
  return lesson.contentLanguage ?? (lesson.island === 'language' ? 'en' : childLanguage);
}

type Solvers = {
  [T in ActivityType]: (
    page: Page,
    activity: ActivityOf<T>,
    language: 'en' | 'vi',
  ) => Promise<void>;
};

const exactButton = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function tapCorrectChoice(
  page: Page,
  { choices }: { choices: Choice[] },
  language: 'en' | 'vi',
): Promise<void> {
  const correct = choices.find((choice) => choice.correct);
  await exactButton(page, labelText(correct!.label, language)).click();
}

/** Gives the right answer, as a child would. */
const SOLVERS: Solvers = {
  'tap-choice': tapCorrectChoice,
  'listen-and-pick': tapCorrectChoice,
  'count-objects': (page, { count }) => exactButton(page, String(count)).click(),
  sequence: async (page, { items }, language) => {
    for (const { label } of items) await exactButton(page, labelText(label, language)).click();
  },
  'multi-choice': async (page, { choices }, language) => {
    for (const { label, correct } of choices)
      if (correct) await exactButton(page, labelText(label, language)).click();
  },
  'sort-groups': async (page, { items }) => {
    for (const { id, group } of items) {
      await page.locator(`[data-item-id="${id}"]`).click();
      await page
        .locator(`[data-target-id="${group}"] > button`)
        .first()
        .click({ position: { x: 12, y: 12 } });
    }
  },
  'fill-blank': async (page, { input, blanks }, language) => {
    for (const { id, answer } of blanks) {
      const text = labelText(answer, language);
      if (input === 'number') {
        for (const digit of text) await exactButton(page, digit).click();
        continue;
      }
      // A filled blank has the name of its word, and there may be two equal tiles.
      await page
        .locator('[data-item-id]:enabled', { hasText: new RegExp(`^${text}$`) })
        .first()
        .click();
      await page.locator(`[data-target-id="${id}"]`).click();
    }
  },
  'short-answer': async (page, { accepted }, language) => {
    const answer = accepted ? (accepted[language] ?? accepted.en)[0]! : 'Rex';
    await page.getByRole('textbox').fill(answer);
  },
  'drag-match': async (page, { pairs }) => {
    for (const { id } of pairs) {
      await page.locator(`[data-item-id="${id}"]`).click();
      await page.locator(`[data-target-id="${id}"]`).click();
    }
  },
};

export function isOwnWords(activity: Activity): boolean {
  return activity.type === 'short-answer' && activity.accepted === undefined;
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
  const button = (name: string) => exactButton(page, name);
  const solve = SOLVERS[activity.type] as Solvers[ActivityType] as (
    ...values: [Page, Activity, 'en' | 'vi']
  ) => Promise<void>;
  await solve(page, activity, answerLanguage);
  await beforeCheck();
  const { check, done } = {
    en: { check: 'Check', done: 'Done' },
    vi: { check: 'Kiểm tra', done: 'Xong' },
  }[language];
  await button(isOwnWords(activity) ? done : check).click();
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
