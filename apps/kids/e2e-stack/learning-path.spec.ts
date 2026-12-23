import { readFileSync } from 'node:fs';

import { type Catalog, findLesson } from '@dreamylearn/lesson-schema';
import { expect, type Page, test } from '@playwright/test';

import { readSeedLesson, solveActivity } from '../e2e/solve';
import { linkDevice, openPass, syncOnReturn } from './child-device';
import { signUpWithChild } from './sign-up';

const CATALOG = JSON.parse(
  readFileSync(new URL('../../../content/catalog.json', import.meta.url), 'utf8'),
) as Catalog;
const FIRST = 'lang-letters-01';
const SECOND = 'math-count-01';
const THIRD = 'math-count-02';

test('a child plays the path of their adult, also offline, and the adult sees it', async ({
  page: parent,
  browser,
  baseURL,
}) => {
  const password = await signUpWithChild(parent);
  await openPass(parent, password);
  const child = await linkDevice(parent, browser, baseURL);

  await makePath(parent, 'Weekend', [FIRST, SECOND, THIRD]);
  await parent.getByText('Mai', { exact: true }).click();
  await expect(parent.getByRole('switch', { name: 'Mai' })).toBeChecked();

  await syncOnReturn(child);
  await child.goto('/map');
  await child.getByRole('button', { name: 'My path, 0 stars' }).click();
  await expect(child.getByRole('heading', { name: 'Weekend' })).toBeVisible();
  await expect(child.getByRole('listitem')).toHaveCount(3);
  // The next two lessons are downloaded here.
  await child.waitForLoadState('networkidle');

  await child.getByRole('button', { name: 'Play' }).click();
  await expect(child).toHaveURL(`/lesson/${FIRST}?from=path`);
  const activities = readSeedLesson(FIRST).activities;
  await expect(child.getByRole('button', { name: 'Check' })).toBeVisible();
  await child.context().setOffline(true);
  for (const activity of activities) await solveActivity(child, activity);
  await expect(child.getByRole('heading', { name: 'You did it!' })).toBeVisible();
  await child.getByRole('button', { name: 'Next lesson' }).click();
  await expect(child).toHaveURL(`/lesson/${SECOND}?from=path`);
  await expect(child.getByRole('button', { name: 'Check' })).toBeVisible();

  await child.context().setOffline(false);
  await syncOnReturn(child);
  await child.goto('/path');
  await expect(child.getByRole('button', { name: /^2\..*You are here$/ })).toBeVisible();

  await parent.getByRole('tab', { name: 'Progress' }).click();
  await expect(parent.getByText('1 of 3 lessons')).toBeVisible();
  await child.context().close();
});

async function makePath(parent: Page, name: string, lessonIds: string[]): Promise<void> {
  await parent.getByRole('tab', { name: 'Paths' }).click();
  await parent.getByRole('button', { name: 'New path' }).click();
  await parent.getByLabel('Name').fill(name);
  for (const lessonId of lessonIds) {
    const { title } = findLesson(CATALOG, lessonId)!.lesson;
    await parent.getByRole('searchbox').fill(title.en);
    await parent.getByRole('button', { name: `Add: ${title.en}`, exact: true }).click();
  }
  await parent.getByRole('button', { name: 'Save' }).click();
  await expect(parent.getByRole('heading', { name })).toBeVisible();
}
