import { expect, type Page, type Request, test } from '@playwright/test';

import { REVIEWER, signIn } from '../../admin/e2e-stack/sign-in';
import { drawWithMouse, expectReady } from '../e2e/drawing';
import { linkDevice, openPass, syncOnReturn } from './child-device';
import { MEDIA_ROOT, servePublishedPacks } from './published-packs';
import { passGrownUpQuestion, signUpWithChild } from './sign-up';

const STUDIO = process.env.ADMIN_URL ?? 'http://localhost:5174';
/** One day of play time and events is far smaller; the smallest drawing is larger. */
const LARGEST_MESSAGE = 2_000;

test.describe.configure({ mode: 'serial' });

test('a picture goes from the Studio to a child, who colors it offline; only numbers come back', async ({
  page: parent,
  browser,
  baseURL,
}, testInfo) => {
  test.setTimeout(240_000);
  parent.setDefaultTimeout(20_000);
  test.skip(!MEDIA_ROOT, 'Set Media__LocalRoot (written by the run-local start script).');
  const fileName = `owl ${testInfo.project.name} ${Date.now() % 100_000}`;
  const size = parent.viewportSize()!;
  const filmed = (person: string) => ({
    viewport: size,
    recordVideo: { dir: testInfo.outputPath(person), size },
  });
  const studio = await (
    await browser.newContext({ baseURL: STUDIO, ...filmed('studio') })
  ).newPage();
  studio.setDefaultTimeout(20_000);
  const row = studio.getByRole('listitem', { name: fileName, exact: true });

  await test.step('a scan becomes lines, and is hidden at first', async () => {
    await signIn(studio, REVIEWER);
    await studio.getByRole('link', { name: 'Art corner' }).click();
    await studio.getByLabel('Choose pictures').setInputFiles({
      name: `${fileName}.png`,
      mimeType: 'image/png',
      buffer: await drawScan(studio),
    });
    await studio.getByRole('button', { name: 'Add, hidden for now' }).click();
    await expect(row.getByText('Hidden', { exact: true })).toBeVisible();
    await studio.screenshot({ path: testInfo.outputPath('studio.png'), fullPage: true });
  });

  await test.step('it can be tried before children see it', async () => {
    const opened = studio.waitForEvent('popup');
    await row.getByRole('button', { name: 'Try' }).click();
    const desk = await opened;
    await expectReady(desk);
    await drawWithMouse(desk, [0.3, 0.3], [0.6, 0.6]);
    await desk.close();
  });

  await test.step('it needs both names, then it is published', async () => {
    await row.getByRole('button', { name: 'Show to children' }).click();
    await expect(studio.getByRole('alert')).toContainText('both languages');
    await row.getByLabel('Name in Vietnamese').fill('Cú mèo');
    await row.getByLabel('Name in Vietnamese').blur();
    await row.getByRole('button', { name: 'Show to children' }).click();
    await expect(row.getByText('Children see it')).toBeVisible();
    await studio.getByText(/^Not published yet/).click();
    await expect(studio.getByText(`New: ${fileName}`)).toBeVisible();
    await studio.getByRole('button', { name: 'Publish' }).click();
    await expect(studio.getByText('Published', { exact: true })).toBeVisible();
    await studio.context().close();
  });

  const password = await signUpWithChild(parent);
  await openPass(parent, password);
  const child = await linkDevice(parent, browser, baseURL, filmed('child'));
  child.setDefaultTimeout(20_000);
  const network = await servePublishedPacks(child);
  const messages = recordMessages(child);

  await test.step('the child colors it without a network and finds it again', async () => {
    await child.goto('/draw');
    await untilKeptOffline(child);
    const picture = child.getByRole('button', { name: fileName, exact: true });
    await expect(picture).toBeVisible();
    network.online = false;
    await child.context().setOffline(true);
    await picture.click();
    await expectReady(child);
    await drawWithMouse(child, [0.2, 0.2], [0.5, 0.7], [0.8, 0.3]);
    await child.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(child.getByRole('heading', { name: 'My drawings' })).toBeVisible();
    await expect(
      child.getByRole('button', { name: new RegExp(`${fileName}\\s+Keep`) }),
    ).toBeVisible();
  });

  await test.step('the parent sees minutes and the number of drawings', async () => {
    network.online = true;
    await child.context().setOffline(false);
    await syncOnReturn(child);
    await parent.getByRole('tab', { name: 'Progress' }).click();
    await expect(parent.getByText(/^Last 7 days: \d min, 1 drawing$/)).toBeVisible();
    await parent.screenshot({ path: testInfo.outputPath('parent.png'), fullPage: true });
  });

  expect(messages.length).toBeGreaterThan(0);
  for (const { address, size, text } of messages) {
    expect(size, address).toBeLessThan(LARGEST_MESSAGE);
    expect(text, address).not.toMatch(/data:|blob:|image\/|RIFF|PNG/);
  }
  await child.context().close();
});

test('signing out names the drawings before it deletes them', async ({ page }) => {
  test.setTimeout(120_000);
  const password = await signUpWithChild(page);
  await openPass(page, password);
  await page.getByRole('button', { name: 'Play as Mai' }).click();
  await expect(page.getByRole('heading', { name: 'Your world' })).toBeVisible();
  await page.goto('/draw');
  await page.getByRole('button', { name: 'Blank page' }).click();
  await expectReady(page);
  await drawWithMouse(page, [0.2, 0.2], [0.7, 0.7]);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My drawings' })).toBeVisible();

  await page.goto('/parent');
  await passGrownUpQuestion(page);
  await page.getByRole('button', { name: 'Log out' }).click();
  const question = page.getByRole('alert');
  await expect(question).toContainText('1 drawing on this device will be deleted');
  await question.getByRole('button', { name: 'Stay logged in' }).click();
  await expect(question).toBeHidden();

  await page.getByRole('button', { name: 'Log out' }).click();
  await question.getByRole('button', { name: 'Sign out and delete them' }).click();
  await expect(page.getByRole('tab', { name: 'Create account' })).toBeVisible();
});

/** A photo of dark lines on gray paper. */
async function drawScan(page: Page): Promise<Buffer> {
  const address = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 700;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#e6e4df';
    context.fillRect(0, 0, 900, 700);
    context.lineWidth = 12;
    context.strokeStyle = '#26282a';
    for (const [x, y, radius] of [
      [450, 350, 280],
      [350, 270, 70],
      [550, 270, 70],
    ] as const) {
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.stroke();
    }
    return canvas.toDataURL('image/png');
  });
  return Buffer.from(address.split(',')[1]!, 'base64');
}

/** The app and all pictures are stored in the background of the first visit. */
async function untilKeptOffline(page: Page): Promise<void> {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.waitForLoadState('networkidle');
  await page.reload();
  await page.waitForLoadState('networkidle');
}

function recordMessages(page: Page): { address: string; size: number; text: string }[] {
  const messages: { address: string; size: number; text: string }[] = [];
  page.context().on('request', (request: Request) => {
    const body = request.postDataBuffer();
    if (request.method() === 'GET') return;
    const text = body?.toString('latin1') ?? '';
    messages.push({ address: request.url(), size: body?.length ?? 0, text });
  });
  return messages;
}
