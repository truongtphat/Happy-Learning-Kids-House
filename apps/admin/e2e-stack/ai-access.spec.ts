import type { LessonPack } from '@dreamylearn/lesson-schema';
import { type Browser, expect, type Page, test } from '@playwright/test';

import { openForChild } from '../../kids/e2e/open-child';
import { solveActivity } from '../../kids/e2e/solve';
import { MEDIA_ROOT, servePublishedPacks } from '../../kids/e2e-stack/published-packs';
import { checkEverySize, SIZES } from './accessibility';
import { AiTool } from './ai-tool';
import { REVIEWER, signIn } from './sign-in';

const KIDS = process.env.KIDS_URL ?? 'http://localhost:5173';
const PASSWORD = 'a-long-word-for-lan';
const REASON = 'The hat hides the bird. Please choose another one.';

test.skip(({ viewport }) => viewport?.width !== 1366, 'This test opens a phone itself.');
test.skip(!MEDIA_ROOT, 'Set Media__LocalRoot (written by the run-local start script).');
test.describe.configure({ mode: 'serial' });
const suffix = Date.now() % 100_000;

type Island = { island: string; levels: { levelId: string }[] };

test('someone designs with their AI tool, an admin decides, a child plays it', async ({
  page,
  browser,
}) => {
  test.setTimeout(300_000);
  page.setDefaultTimeout(20_000);
  const name = `Lan ${suffix}`;
  const email = `lan${suffix}@example.com`;
  const lessonTitle = `Count to five ${suffix}`;
  const lan = await openPage(browser, { width: 375, height: 667 });
  let tool: AiTool;
  let lesson: LessonPack;
  const slug = `e2e-count-${suffix}`;

  await test.step('Lan asks for access and an admin approves', async () => {
    await signIn(page, REVIEWER);
    await turnOn(page);
    const requests = page.getByLabel('New people may request access');
    if (!(await requests.isChecked())) await requests.click();
    await expect(requests).toBeChecked();

    await lan.goto('/sign-in');
    await lan.getByRole('link', { name: 'Request access' }).click();
    await lan.getByLabel('Your name').fill(name);
    await lan.getByLabel('Email').fill(email);
    await lan.getByLabel(/^Password/).fill(PASSWORD);
    await lan.getByLabel('What would you like to make?').fill('A counting lesson');
    for (const area of ['Lessons', 'Art corner', 'Scenes']) await lan.getByLabel(area).check();
    await lan.getByLabel('I accept the contributor terms.').check();
    await lan.getByRole('button', { name: 'Send request' }).click();
    await expect(lan.getByText('Thank you.')).toBeVisible();
    await lan.getByRole('link', { name: 'To the sign-in page' }).click();
    await enterPassword(lan, email);
    const word = /check word: (.+?)\. Tell/.exec(
      (await lan.getByText('Your check word:').textContent()) ?? '',
    )![1]!;

    await page.getByRole('link', { name: 'People' }).click();
    await page.getByRole('button', { name: `Approve: ${name}` }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/Enter the check word/).fill(word);
    for (const area of ['Lessons', 'Art corner', 'Scenes']) await dialog.getByLabel(area).check();
    await dialog.getByRole('button', { name: 'Approve' }).click();
    await expect(page.getByText(`${email} · Contributor · Approved`)).toBeVisible();
  });

  await test.step('Lan connects a tool', async () => {
    tool = await AiTool.connect(lan, async () => {
      await expect(
        lan.getByText('Claude Code wants to use your DreamyLearn account'),
      ).toBeVisible();
      await lan.getByRole('button', { name: 'Allow', exact: true }).click();
    });
  });

  await test.step('it reads the guide and makes a lesson, a coloring picture and a scene', async () => {
    const { text } = await tool.make<{ text: string }>('get_guide', { name: 'lessons' });
    lesson = JSON.parse(/```json\n([\s\S]*?)```/.exec(text)![1]!) as LessonPack;
    const { islands } = await tool.make<{ islands: Island[] }>('list_levels');
    const draft = await tool.make<{ lessonId: string; version: number }>('create_lesson', {
      levelId: islands.find(({ island }) => island === 'math')!.levels[0]!.levelId,
      title: { en: lessonTitle, vi: `Đếm đến năm ${suffix}` },
      content: lesson,
      slug,
    });
    await tool.make('submit_lesson', { lessonId: draft.lessonId, version: draft.version });

    await tool.make('propose_coloring_picture', {
      name: { en: `Balloon ${suffix}`, vi: `Bóng bay ${suffix}` },
      theme: 'other',
      picture: await tool.upload('Coloring', 'Balloon', await drawBalloon(page)),
    });

    const { scenes } = await tool.make<{ scenes: { sceneId: string }[] }>('list_scenes');
    const { sceneId } = scenes[0]!;
    const { content, version } = await tool.make<{
      content: { scene: SceneData };
      version: number;
    }>('get_scene', { sceneId });
    await tool.make('propose_scene', {
      name: { en: `Party ${suffix}`, vi: `Bữa tiệc ${suffix}` },
      scene: { ...content.scene, outfit: { ...content.scene.outfit, head: 'party-hat' } },
      copyOf: sceneId,
      version,
    });
  });

  await test.step('an admin publishes the lesson, takes the picture and declines the scene', async () => {
    await openFromInbox(page, lessonTitle);
    await expect(page.getByText(`Made with Claude Code by ${name}`)).toBeVisible();
    await checkReview(page, 'lesson review');
    await page.getByRole('button', { name: 'Approve and publish' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Approve and publish' }).click();
    await expect(page.getByRole('status').getByText('Published', { exact: true })).toBeVisible();

    await openFromInbox(page, `Balloon ${suffix}`);
    await checkReview(page, 'coloring picture');
    await page.getByRole('button', { name: 'Accept as draft' }).click();
    await expect(page).toHaveURL(/\/art-corner/);
    await expect(page.locator(`input[value="Balloon ${suffix}"]`)).toBeVisible();

    await openFromInbox(page, `Party ${suffix}`);
    await checkReview(page, 'scene');
    await page.getByRole('button', { name: 'Decline' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('textbox').fill(REASON);
    await dialog.getByRole('button', { name: 'Decline' }).click();
    await expect(page).toHaveURL(/\/inbox$/);
  });

  await test.step('the tool and Lan read the reason', async () => {
    const work = await tool.make('list_my_work', { kind: 'Proposals' });
    expect(JSON.stringify(work)).toContain(REASON);
    await lan.goto('/inbox');
    await expect(lan.getByText(REASON)).toBeVisible();
  });

  await test.step('a child plays the lesson to the end', async () => {
    const child = await openPage(browser, { width: 390, height: 844 }, KIDS);
    await servePublishedPacks(child);
    await openForChild(child);
    await child.goto(`/lesson/${slug}`);
    for (const activity of lesson.activities) await solveActivity(child, activity);
    await expect(child.getByRole('heading', { name: 'You did it!' })).toBeVisible();
    await child.context().close();
  });

  await test.step('the numbers are right, for the admin and for Lan', async () => {
    await page.goto('/ai-access/usage');
    const row = page
      .getByRole('region', { name: 'People' })
      .getByRole('row')
      .filter({ hasText: name });
    // Made, accepted, declined, taken back, waiting, rounds; the calls come first.
    await expect(row.getByRole('cell')).toHaveText([/^\d+$/, '3', '2', '1', '0', '0', '1']);
    await lan.goto('/ai-access/usage');
    await expect(lan.getByText('2 of 3')).toBeVisible();
    await expect(lan.getByRole('region', { name: 'People' })).toBeHidden();
  });

  await test.step('a disconnected tool can do nothing more', async () => {
    await lan.goto('/ai-access');
    await lan.getByRole('button', { name: /^Disconnect: Claude Code/ }).click();
    await expect(lan.getByText('No AI tool is connected.')).toBeVisible();
    expect(await tool.status()).toBe(401);
    await lan.context().close();
  });
});

test('a guest proposes an idea with a key, until the access ends', async ({ page }) => {
  test.setTimeout(120_000);
  const name = `Hoa ${suffix}`;
  const idea = `A music island ${suffix}`;
  await signIn(page, REVIEWER);
  await turnOn(page);
  await page.getByRole('link', { name: 'Guests' }).click();
  await page.getByRole('button', { name: 'New guest access' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name of the guest').fill(name);
  await dialog.getByLabel('Ideas').check();
  await dialog.getByLabel(/This person accepted/).check();
  await dialog.getByRole('button', { name: 'Make key' }).click();
  await expect(page.getByText('Copy this key now')).toBeVisible();
  const guest = AiTool.guest((await dialog.locator('code').first().textContent())!.trim());
  await page.getByRole('button', { name: 'I copied the key' }).click();

  await guest.make('propose_idea', { title: idea, text: 'Children hear a rhythm and tap it.' });
  expect((await guest.call('list_levels')).error).toBe('area_missing');

  await openFromInbox(page, idea);
  await page.getByRole('button', { name: 'Keep this idea' }).click();
  await expect(page).toHaveURL(/\/inbox$/);
  const work = JSON.stringify(await guest.make('list_my_work', { kind: 'Proposals' }));
  expect(work.toLowerCase()).toContain('accepted');

  await page.goto('/ai-access/guests');
  await page.getByRole('button', { name: `End access: ${name}` }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'End access' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: name })).toContainText('Ended');
  expect(await guest.status()).toBe(401);
});

type SceneData = { outfit: { head: string } };

async function openPage(
  browser: Browser,
  viewport: { width: number; height: number },
  baseURL = process.env.ADMIN_URL ?? 'http://localhost:5174',
): Promise<Page> {
  const opened = await (await browser.newContext({ baseURL, viewport })).newPage();
  opened.setDefaultTimeout(20_000);
  return opened;
}

async function enterPassword(page: Page, email: string): Promise<void> {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

async function turnOn(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'AI access' }).click();
  const isOn = page.getByText('AI access is on');
  await expect(isOn.or(page.getByText('AI access is off'))).toBeVisible();
  if (!(await isOn.isVisible()))
    await page.getByRole('button', { name: 'Turn on AI access' }).click();
  await expect(isOn).toBeVisible();
}

/** The decision must be readable on every screen, before it is made. */
async function checkReview(page: Page, screen: string): Promise<void> {
  await checkEverySize(page, screen);
  await page.setViewportSize(SIZES[0]!);
}

async function openFromInbox(page: Page, title: string): Promise<void> {
  await page.goto('/inbox');
  await page.getByRole('link', { name: `Review: ${title}` }).click();
  // The list stays until the next screen is loaded, and shows the same words.
  await expect(page.getByRole('heading', { name: 'Inbox', exact: true })).toBeHidden();
}

/** Dark lines on white, as the guide asks. */
async function drawBalloon(page: Page): Promise<Buffer> {
  const address = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1000;
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#fff';
    pen.fillRect(0, 0, 1000, 1000);
    pen.lineWidth = 14;
    pen.beginPath();
    pen.ellipse(500, 380, 260, 310, 0, 0, Math.PI * 2);
    pen.moveTo(500, 690);
    pen.quadraticCurveTo(420, 800, 520, 940);
    pen.stroke();
    return canvas.toDataURL('image/png');
  });
  return Buffer.from(address.split(',')[1]!, 'base64');
}
