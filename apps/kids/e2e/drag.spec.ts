import { expect, type Locator, type Page, test } from '@playwright/test';

import { openLessonWith, readExamples } from './example-lesson';
import { openForChild } from './open-child';
import { readSeedLesson, solveActivity } from './solve';

const LESSON_ID = 'lang-words-01';

async function centerOf(locator: Locator): Promise<{ x: number; y: number }> {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** A real pointer, because only the browser knows what lies under it. */
async function dragWithMouse(page: Page, item: Locator, target: Locator): Promise<void> {
  const from = await centerOf(item);
  const to = await centerOf(target);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
}

async function dragWithFinger(page: Page, item: Locator, target: Locator): Promise<void> {
  const from = await centerOf(item);
  const to = await centerOf(target);
  const session = await page.context().newCDPSession(page);
  const touch = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    touchPoints: { x: number; y: number }[],
  ) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [from]);
  for (const part of [0.25, 0.5, 0.75, 1]) {
    await touch('touchMove', [
      { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part },
    ]);
  }
  await touch('touchEnd', []);
}

test('matching: a picture can be dragged to its place', async ({ page, hasTouch }) => {
  const { activities } = readSeedLesson(LESSON_ID);
  const index = activities.findIndex(({ type }) => type === 'drag-match');
  const activity = activities[index]!;
  if (activity.type !== 'drag-match') throw new Error('choose a lesson with matching');
  await openForChild(page);
  await page.goto(`/lesson/${LESSON_ID}`);
  for (const before of activities.slice(0, index)) await solveActivity(page, before);

  const drag = hasTouch ? dragWithFinger : dragWithMouse;
  for (const { id } of activity.pairs) {
    const item = page.locator(`[data-item-id="${id}"]`);
    await drag(page, item, page.locator(`[data-target-id="${id}"]`));
    // A placed item keeps its spot and cannot be used twice.
    await expect(item).toBeDisabled();
  }
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible();
});

test.describe('newer formats', () => {
  // The service worker would fetch the lesson itself, past the changed one.
  test.use({ serviceWorkers: 'block' });

  test('sorting: an item can be dragged into a group, and on to another one', async ({
    page,
    hasTouch,
  }) => {
    const activity = readExamples('sort-groups')[0]!;
    if (activity.type !== 'sort-groups') throw new Error('the example has another format');
    await openLessonWith(page, [activity], 'en');

    const drag = hasTouch ? dragWithFinger : dragWithMouse;
    const itemIn = (itemId: string, groupId: string) =>
      page.locator(`[data-target-id="${groupId}"] [data-item-id="${itemId}"]`);
    const dragTo = async (itemId: string, groupId: string) => {
      const group = page.locator(`[data-target-id="${groupId}"]`);
      await drag(page, page.locator(`[data-item-id="${itemId}"]`), group);
      await expect(itemIn(itemId, groupId)).toBeVisible();
    };
    const [first] = activity.items;
    const otherGroup = activity.groups.find(({ id }) => id !== first!.group)!;
    await dragTo(first!.id, otherGroup.id);
    for (const { id, group } of activity.items) await dragTo(id, group);
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    // Only a right answer locks the items.
    await expect(page.locator(`[data-item-id="${first!.id}"]`)).toBeDisabled();
  });

  test('blanks: a word can be dragged into its place', async ({ page, hasTouch }) => {
    const activity = readExamples('fill-blank')[0]!;
    if (activity.type !== 'fill-blank') throw new Error('the example has another format');
    await openLessonWith(page, [activity], 'en');

    const drag = hasTouch ? dragWithFinger : dragWithMouse;
    for (const [id, word] of [
      ['b1', 'bird'],
      ['b2', 'fish'],
    ] as const) {
      const blank = page.locator(`[data-target-id="${id}"]`);
      await drag(page, page.locator('[data-item-id]', { hasText: word }), blank);
      await expect(blank).toHaveText(word);
    }
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible();
  });
});
