import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, type FrameLocator, type Page, test } from '@playwright/test';

import { STUDIO_ORIGIN } from '../playwright.config';

type Place = { x: number; bottom: number; width: number };
type Rect = { x: number; y: number; width: number; height: number };
type Layout = Record<'playArea' | 'card' | 'nunu', Rect>;
type StudioWindow = Window & { messages: ({ type: string } & Partial<Layout>)[] };

const FOREST = join(import.meta.dirname, '../../../content/scenes/forest');
const PICTURES = readdirSync(FOREST)
  .filter((file) => file.endsWith('.webp'))
  .map((file) => [file, readFileSync(join(FOREST, file)).toString('base64')] as const);

function forest() {
  return JSON.parse(readFileSync(join(FOREST, 'scene.json'), 'utf8')) as {
    friends: { place: Place; phonePlace?: Place }[];
  };
}

/** A page at the Studio's address with the preview in a frame, as in the scene editor. */
async function openEditor(page: Page): Promise<FrameLocator> {
  await page.goto(`${STUDIO_ORIGIN}/editor`);
  await page.waitForFunction(() =>
    (window as unknown as StudioWindow).messages.some(({ type }) => type === 'preview-ready'),
  );
  return page.frameLocator('iframe');
}

function send(page: Page, message: object, withPictures = false) {
  return page.evaluate(
    ([data, files]) => {
      const pictures = Object.fromEntries(
        files.map(([name, base64]) => [
          name,
          new Blob([Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0))], {
            type: 'image/webp',
          }),
        ]),
      );
      const target = document.querySelector('iframe')!.contentWindow!;
      target.postMessage({ type: 'preview-scene', ...data, pictures }, 'http://localhost:4173');
    },
    [message, withPictures ? PICTURES : []] as const,
  );
}

const lastLayout = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as StudioWindow).messages
        .filter(({ type }) => type === 'preview-layout')
        .at(-1) as unknown as Layout,
  );

test('a scene from the Studio is shown, followed and measured', async ({ page }, testInfo) => {
  const frame = await openEditor(page);
  const scene = forest();
  await send(page, { scene, moment: 'thinking', language: 'en' }, true);

  await expect(frame.getByText('How many flowers?')).toBeVisible();
  const friend = frame.locator('[data-friend]').first();
  await expect(friend.locator('img')).toHaveJSProperty('complete', true);
  await page.screenshot({ path: testInfo.outputPath('thinking.png') });

  // The places sent to the Studio are the ones the child sees.
  await expect
    .poll(async () => (await lastLayout(page))?.card.height ?? 0)
    .toBeCloseTo((await frame.locator('[data-card-face]').boundingBox())!.height, 0);
  const { playArea, nunu } = await lastLayout(page);
  expect(nunu.x).toBeGreaterThanOrEqual(playArea.x);

  // Moving quickly: sixty messages, one page.
  await friend.evaluate((node) => node.setAttribute('data-same-page', ''));
  for (let step = 1; step <= 60; step += 1) {
    const { place, phonePlace } = scene.friends[0]!;
    // An upright tablet uses the place for phones, too.
    place.x = phonePlace!.x = 20 + step / 2;
    await send(page, { scene });
  }
  await expect
    .poll(async () => ((await friend.boundingBox())!.x - playArea.x) / playArea.width)
    .toBeCloseTo(0.5, 2);
  await expect(friend).toHaveAttribute('data-same-page', '');

  await send(page, { scene, moment: 'right' });
  await expect(frame.locator('[data-cheer="petals"]')).toBeAttached();
  await page.screenshot({ path: testInfo.outputPath('right.png') });
  await send(page, { scene, moment: 'wrong', language: 'vi' });
  await expect(frame.getByText('Bé đếm lại nhé.')).toBeVisible();
  await expect(frame.locator('[data-cheer]')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('wrong.png') });
});
