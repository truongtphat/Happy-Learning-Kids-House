import { type Browser, expect, type Frame, type Page, test } from '@playwright/test';

import { openForChild } from '../../kids/e2e/open-child';
import { answerRight, readSeedLesson, solveActivity } from '../../kids/e2e/solve';
import { MEDIA_ROOT, servePublishedPacks } from '../../kids/e2e-stack/published-packs';
import { type Box, boxOf, copyForest, handle } from './scene-editor';
import { REVIEWER, signIn } from './sign-in';

const KIDS = process.env.KIDS_URL ?? 'http://localhost:5173';
// No other test makes a draft of it, which would open the lesson differently.
const LESSON = { id: 'lang-letters-04', title: 'Letters P to T' };
const ISLAND = { name: 'Math', lessonId: 'math-count-01' };
const SCREENS = {
  Computer: { width: 1366, height: 768 },
  Tablet: { width: 820, height: 1180 },
  Phone: { width: 390, height: 844 },
};
const MAX_DIFFERENCE_PX = 2;

test.skip(({ viewport }) => viewport?.width !== 1366, 'The editor is made for a computer.');
test.skip(!MEDIA_ROOT, 'Set Media__LocalRoot (written by the run-local start script).');
const suffix = Date.now() % 100_000;
const sceneName = `Meadow ${suffix}`;

test('from an empty scene to the lesson of a child, and back to an earlier version', async ({
  page,
  browser,
}) => {
  test.setTimeout(300_000);
  page.setDefaultTimeout(20_000);
  const editorBoxes: Record<string, Box[]> = {};
  let child: Page;

  await test.step('a blank scene gets a background and two friends', async () => {
    await signIn(page, REVIEWER);
    await page.getByRole('link', { name: 'Scenes' }).click();
    await page.getByRole('button', { name: 'New scene' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Name (English)').fill(sceneName);
    await dialog.getByLabel('Name (Vietnamese)').fill(`Đồng cỏ ${suffix}`);
    await dialog.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('heading', { name: sceneName })).toBeVisible();

    await page.getByRole('button', { name: 'Choose a background' }).click();
    await upload(page, `field ${suffix}`, 'field');
    await page.getByRole('button', { name: 'Add a friend' }).click();
    await upload(page, `fox ${suffix}`, '#c0703a');
    await page.getByRole('button', { name: 'Back to the whole scene' }).click();
    await page.getByRole('button', { name: 'Add a friend' }).click();
    await upload(page, `owl ${suffix}`, '#6d5a8c');
    await expect(handle(page, 'owl')).toBeVisible();
  });

  await test.step('they move by mouse and by keyboard, and a drag is one step to undo', async () => {
    await page.getByLabel('Movement').getByRole('button', { name: 'Hop' }).click();
    const before = await boxOf(handle(page, 'fox'));
    await dragBy(page, 'fox', -6, -40);
    const moved = await boxOf(handle(page, 'fox'));
    expect(moved.y - before.y).toBeCloseTo(-40, -1);
    await page.getByRole('button', { name: 'Undo' }).click();
    expect((await boxOf(handle(page, 'fox'))).y).toBeCloseTo(before.y, 0);
    await page.getByRole('button', { name: 'Do again' }).click();

    await handle(page, 'owl').focus();
    await page.keyboard.press('Shift+ArrowUp');
    await page.keyboard.press('+');
    await expect(page.getByText(/^owl \d+: size 9.5%/)).toBeAttached();
  });

  await test.step('Nunu is dressed and celebrates', async () => {
    await page.getByRole('button', { name: 'Back to the whole scene' }).click();
    await page.getByRole('combobox', { name: 'Nunu wears' }).selectOption('Straw hat');
    await page.getByRole('radio', { name: 'Teal' }).check({ force: true });
    await page.getByRole('combobox', { name: 'Celebration' }).selectOption('Leaves');
    await page.getByRole('button', { name: 'Right answer' }).click();
    await expect(kidsFrame(page).locator('[data-cheer]')).toHaveCount(1);
    await expect(handle(page, 'fox')).toBeHidden();
    await page.getByRole('button', { name: 'Thinking' }).click();
  });

  await test.step('handles lie on the friends on every screen', async () => {
    for (const [screen, { width }] of Object.entries(SCREENS)) {
      await page.getByRole('button', { name: screen, exact: true }).click();
      const frame = page.locator('iframe');
      await expect.poll(async () => frameWidth(page)).toBe(width);
      await expect(handle(page, 'fox')).toBeVisible();
      await page.waitForTimeout(600);
      // Tablets and phones share one place, so it moves before the first of them is measured.
      if (screen === 'Tablet') {
        await dragBy(page, 'fox', 4, -12);
        await page.waitForTimeout(300);
      }
      const shown = await boxOf(frame);
      const scale = shown.width / width;
      const friends = await friendBoxes(await frameOf(page));
      const fox = await boxOf(handle(page, 'fox').locator('..'));
      expectNear({ ...fox, x: fox.x - shown.x, y: fox.y - shown.y }, scaled(friends[0]!, scale));
      editorBoxes[screen] = friends;
    }
    await page.getByRole('button', { name: 'Computer', exact: true }).click();
  });

  await test.step('it is checked, published and chosen', async () => {
    await publish(page);
    await page.getByRole('link', { name: 'Scenes' }).last().click();
    await page.getByRole('button', { name: `Choose a scene: ${ISLAND.name}` }).click();
    await chooseScene(page, sceneName);
    await page.goto('/lessons');
    await page.getByLabel('Find a lesson').fill(LESSON.title);
    await page.getByRole('link', { name: LESSON.title }).click();
    await page.getByRole('link', { name: 'Version 1' }).click();
    await page.getByRole('button', { name: 'Choose a scene' }).click();
    await chooseScene(page, sceneName);
  });

  await test.step('children see it exactly so, also offline', async () => {
    for (const [screen, viewport] of Object.entries(SCREENS)) {
      const opened = await openChild(browser, viewport, LESSON.id);
      await expect(opened.locator('[data-head-item="straw-hat"]')).toBeVisible();
      const friends = await friendBoxes(opened);
      friends.forEach((friend, index) => expectNear(friend, editorBoxes[screen]![index]!));
      await opened.context().close();
    }
    child = await openChild(browser, SCREENS.Computer, ISLAND.lessonId);
    await expect(child.locator('[data-friend]')).toHaveCount(2);
    await answerRight(child, ISLAND.lessonId);
    await expect(child.locator('[data-cheer]')).toHaveCount(1);
  });

  await test.step('a new version does not disturb the open lesson', async () => {
    await page.goto('/scenes');
    await page.getByRole('listitem', { name: sceneName }).getByRole('link').click();
    await handle(page, 'owl').focus();
    await page.keyboard.press('Delete');
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await publish(page);
    await expect(page.getByRole('button', { name: /^Use this version again/ })).toHaveCount(2);

    await expect(child.locator('[data-friend]')).toHaveCount(2);
    await child.getByRole('button', { name: 'Next', exact: true }).click();
    for (const activity of readSeedLesson(ISLAND.lessonId).activities.slice(1))
      await solveActivity(child, activity);
    await expect(child.getByRole('heading', { name: 'You did it!' })).toBeVisible();
    await child.context().close();
    const again = await openChild(browser, SCREENS.Computer, ISLAND.lessonId);
    await expect(again.locator('[data-friend]')).toHaveCount(1);
    await again.context().close();
  });

  await test.step('version 1 comes back after publishing', async () => {
    await page.getByRole('button', { name: 'Use this version again: Version 1' }).click();
    await expect(handle(page, 'owl')).toBeVisible();
    await expect(page.getByText('Changed since publishing')).toBeVisible();
    await publish(page);
    const again = await openChild(browser, SCREENS.Computer, ISLAND.lessonId);
    await expect(again.locator('[data-friend]')).toHaveCount(2);
    await again.context().close();
  });

  await test.step('everything goes back, and an unused scene can be archived', async () => {
    await page.goto('/scenes');
    const card = page.getByRole('listitem', { name: sceneName });
    await card.getByRole('button', { name: 'Archive' }).click();
    const question = page.getByRole('dialog');
    await expect(question.getByRole('button', { name: 'Archive' })).toBeDisabled();
    await question.getByRole('button', { name: 'Cancel' }).click();

    await page.getByRole('button', { name: `Choose a scene: ${ISLAND.name}` }).click();
    await chooseScene(page, 'Underwater');
    await page.goto('/lessons');
    await page.getByLabel('Find a lesson').fill(LESSON.title);
    await page.getByRole('link', { name: LESSON.title }).click();
    await page.getByRole('link', { name: 'Version 1' }).click();
    await page.getByRole('button', { name: 'Choose a scene' }).click();
    await chooseScene(page, 'Same as the island');
    await page.goto('/scenes');
    await card.getByRole('button', { name: 'Archive' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Archive' }).click();
    await expect(card).toBeHidden();
  });
});

test('two windows lose nothing', async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, REVIEWER);
  await copyForest(page, `Copy ${suffix}`);
  const second = await page.context().newPage();
  await second.goto(page.url());
  await handle(second, 'bird').focus();
  await second.keyboard.press('ArrowUp');
  await expect(second.getByText('Saved', { exact: true })).toBeVisible();
  await second.waitForTimeout(1_500);

  await handle(page, 'ladybug').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText(/changed in another window/)).toBeVisible();
  const mine = await placeInFrame(page, 'ladybug');
  const address = page.url();
  await page.getByRole('button', { name: 'Keep mine as a copy' }).click();
  await expect(page).not.toHaveURL(address);
  await expect(handle(page, 'ladybug')).toBeVisible();
  expectNear(await placeInFrame(page, 'ladybug'), mine);
  await second.close();
});

test('a finger moves a friend', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    viewport: { width: 1180, height: 820 },
  });
  const page = await context.newPage();
  await signIn(page, REVIEWER);
  await copyForest(page, `Touch ${suffix}`);
  const before = await boxOf(handle(page, 'bird'));
  const from = { x: before.x + before.width / 2, y: before.y + before.height / 2 };
  const cdp = await context.newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: y === undefined ? [] : [{ x: from.x, y }],
    });
  await touch('touchStart', from.y);
  for (const step of [10, 25, 40]) await touch('touchMove', from.y - step);
  await touch('touchEnd');
  expect((await boxOf(handle(page, 'bird'))).y).toBeCloseTo(before.y - 40, -1);
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await context.close();
});

const kidsFrame = (page: Page) => page.frameLocator('iframe[title="Live preview"]');

const scaled = (box: Box, scale: number): Box => ({
  x: box.x * scale,
  y: box.y * scale,
  width: box.width * scale,
  height: box.height * scale,
});

function expectNear(actual: Box, expected: Box): void {
  for (const side of ['x', 'y', 'width', 'height'] as const)
    expect(Math.abs(actual[side] - expected[side]), side).toBeLessThanOrEqual(MAX_DIFFERENCE_PX);
}

async function frameOf(page: Page): Promise<Frame> {
  const element = await page.locator('iframe[title="Live preview"]').elementHandle();
  return (await element!.contentFrame())!;
}

const frameWidth = async (page: Page) => (await frameOf(page)).evaluate(() => window.innerWidth);

/** Friends in real pixels of the kids app, in the order they are drawn. */
const friendBoxes = (kids: Page | Frame): Promise<Box[]> =>
  kids.locator('[data-friend]').evaluateAll((friends) =>
    friends.map((friend) => {
      const { x, y, width, height } = friend.getBoundingClientRect();
      return { x, y, width, height };
    }),
  );

async function dragBy(page: Page, name: string, x: number, y: number): Promise<void> {
  const box = await boxOf(handle(page, name));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + x, box.y + box.height / 2 + y, { steps: 8 });
  await page.mouse.up();
}

/** Messages above the picture move it down, so only the place inside it counts. */
async function placeInFrame(page: Page, name: string): Promise<Box> {
  const [friend, frame] = [await boxOf(handle(page, name)), await boxOf(page.locator('iframe'))];
  return { ...friend, x: friend.x - frame.x, y: friend.y - frame.y };
}

/** A drawing on white paper, or a whole field as a background. */
async function upload(page: Page, name: string, color: string): Promise<void> {
  const address = await page.evaluate((fill) => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = fill === 'field' ? 450 : 800;
    const context = canvas.getContext('2d')!;
    context.fillStyle = fill === 'field' ? '#dfeee0' : '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = fill === 'field' ? '#a9c99a' : fill;
    if (fill === 'field') context.fillRect(0, 300, 800, 150);
    else {
      context.arc(400, 420, 330, 0, Math.PI * 2);
      context.fill();
    }
    return canvas.toDataURL('image/png');
  }, color);
  const dialog = page.getByRole('dialog');
  await dialog.locator('input[type=file]').setInputFiles({
    name: `${name}.png`,
    mimeType: 'image/png',
    buffer: Buffer.from(address.split(',')[1]!, 'base64'),
  });
  await dialog.getByRole('button', { name: 'Upload' }).click();
  await expect(dialog).toBeHidden();
}

async function publish(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Check and publish' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Publish', exact: true })).toBeEnabled();
  await dialog.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/^Published\. Children see it/)).toBeVisible();
}

async function chooseScene(page: Page, name: string): Promise<void> {
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('radio', { name }).check();
  await dialog.getByRole('button', { name: 'Choose a scene' }).click();
  await expect(dialog).toBeHidden();
}

/** Opens the lesson, then once more without a network: that is what the child sees. */
async function openChild(
  browser: Browser,
  viewport: { width: number; height: number },
  lessonId: string,
): Promise<Page> {
  const context = await browser.newContext({ baseURL: KIDS, viewport });
  const child = await context.newPage();
  child.setDefaultTimeout(20_000);
  const network = await servePublishedPacks(child);
  await openForChild(child);
  await child.goto(`/lesson/${lessonId}`);
  await expect(child.locator('[data-friend] img').first()).toBeVisible();
  await child.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await child.waitForLoadState('networkidle');
  await child.reload();
  await child.waitForLoadState('networkidle');
  network.online = false;
  await context.setOffline(true);
  await child.reload();
  await expect(child.locator('[data-friend] img').first()).toBeVisible();
  await child.waitForTimeout(600);
  return child;
}
