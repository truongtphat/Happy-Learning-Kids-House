import { readFileSync } from 'node:fs';

import { type Catalog, findIsland, islandLessons, islandPaths } from '@dreamylearn/lesson-schema';
import { expect, type Locator, type Page, test } from '@playwright/test';

import en from '../src/locales/en.json' with { type: 'json' };
import vi from '../src/locales/vi.json' with { type: 'json' };
import { openForChild } from './open-child';

const SIZES = [
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
  { width: 1366, height: 768 },
];
const LOCALES = { en, vi };
const LIVE_ISLANDS = ['language', 'math'] as const;
/** Five islands and the raft of the Art corner, which comes last. */
const PLACE_COUNT = 6;
const MY_PATH = {
  title: 'Weekend',
  lessonIds: ['math-count-01', 'lang-letters-01', 'math-count-02'],
};
const CATALOG = JSON.parse(
  readFileSync(new URL('../../../content/catalog.json', import.meta.url), 'utf8'),
) as Catalog;
const MIN_TARGET = 56;
const MIN_GAP = 12;

// The sizes are set here, so one project is enough.
test.skip(({ viewport }) => viewport?.width !== 1366, 'runs once, on the desktop project');
test.use({ hasTouch: true });

for (const [language, texts] of Object.entries(LOCALES)) {
  for (const size of SIZES) {
    test.describe(`${language} at ${size.width}×${size.height}`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize(size);
        await page.addInitScript(
          (value) => localStorage.setItem('dreamylearn.language', value),
          language,
        );
        await openForChild(page);
      });

      test('every island can be reached by touch', async ({ page }) => {
        const islands = await openMap(page);
        await expectRoomForFingers(islands);
        await expectBarVisible(page, texts.island.play);
        await expectNoSidewaysScroll(page);

        for (const name of Object.values(texts.islands)) {
          await islands.and(page.getByRole('button', { name: `${name}, ` })).tap();
          if (name === texts.islands.language || name === texts.islands.math) {
            await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
            await page.goBack();
          } else {
            await expect(page.getByRole('status')).toHaveText(texts.map.soonMessage);
          }
        }
      });

      test('every island can be reached by keyboard', async ({ page }) => {
        const islands = await openMap(page);
        await page.getByRole('button', { name: texts.map.stickers }).focus();
        for (let index = 0; index < PLACE_COUNT; index++) {
          await page.keyboard.press('Tab');
          await expect(islands.nth(index)).toBeFocused();
          await expect(islands.nth(index)).toBeInViewport({ ratio: 0.95 });
        }
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Enter');
        await expect(page.getByRole('status')).toHaveText(texts.map.soonMessage);

        await islands.first().focus();
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(/\/island\//);
      });

      test('lessons can be reached by touch and keyboard', async ({ page }) => {
        const paths = LIVE_ISLANDS.flatMap((id) => islandPaths(findIsland(CATALOG, id)!));
        for (const path of paths) {
          const address = `/island/${path.id}?path=${path.contentLanguage ?? 'en'}`;
          const lessonCount = islandLessons(path).length;
          await page.goto(address);
          const stones = page.getByRole('main').getByRole('listitem').getByRole('button');
          await expect(stones).toHaveCount(lessonCount);
          await expectRoomForFingers(stones);
          await expectBarVisible(page, texts.island.play);
          await expectNoSidewaysScroll(page);

          await stones.first().focus();
          for (let index = 1; index < lessonCount; index++) {
            await page.keyboard.press('Tab');
            await expect(stones.nth(index)).toBeFocused();
            await expect(stones.nth(index)).toBeInViewport({ ratio: 0.95 });
          }
          await expectBarVisible(page, texts.island.play);
          await page.keyboard.press('Enter');
          await expect(page).toHaveURL(/\/lesson\//);

          await page.goto(address);
          await stones.last().tap();
          await expect(page).toHaveURL(/\/lesson\//);
        }
      });
    });

    test(`${language} at ${size.width}×${size.height}: my path by touch and keyboard`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.addInitScript(
        (value) => localStorage.setItem('dreamylearn.language', value),
        language,
      );
      await openForChild(page, { path: MY_PATH });
      const places = await openMap(page, PLACE_COUNT + 1);
      await expectRoomForFingers(places);
      await expectBarVisible(page, texts.island.play);
      await expectNoSidewaysScroll(page);

      const boat = page.getByRole('button', { name: `${texts.map.myPath}, ` });
      await boat.tap();
      await expect(page).toHaveURL('/path');
      const stones = page.getByRole('main').getByRole('listitem').getByRole('button');
      await expect(stones).toHaveCount(MY_PATH.lessonIds.length);
      await expectRoomForFingers(stones);
      await expectBarVisible(page, texts.island.play);
      await expectNoSidewaysScroll(page);

      await page.goBack();
      // Read from the device, so it can come just after the islands.
      await expect(boat).toBeVisible();
      await page.getByRole('button', { name: texts.map.stickers }).focus();
      await page.keyboard.press('Tab');
      await expect(boat).toBeFocused();
      await expect(boat).toBeInViewport({ ratio: 0.95 });
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL('/path');
    });
  }
}

async function openMap(page: Page, placeCount = PLACE_COUNT): Promise<Locator> {
  await page.goto('/map');
  const islands = page.getByRole('main').getByRole('listitem').getByRole('button');
  await expect(islands).toHaveCount(placeCount);
  return islands;
}

async function expectRoomForFingers(targets: Locator): Promise<void> {
  const boxes = await targets.evaluateAll((elements) =>
    elements.map((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return { name: element.getAttribute('aria-label'), left, right, top, bottom };
    }),
  );
  const tooSmall = boxes.filter(
    (box) => box.right - box.left < MIN_TARGET || box.bottom - box.top < MIN_TARGET,
  );
  expect(tooSmall).toEqual([]);

  const tooClose = boxes.flatMap((a, index) =>
    boxes.slice(index + 1).flatMap((b) => {
      const across = Math.max(a.left - b.right, b.left - a.right);
      const down = Math.max(a.top - b.bottom, b.top - a.bottom);
      // Browsers place boxes on fractions of a pixel.
      return Math.max(across, down) < MIN_GAP - 0.1 ? [`${a.name} / ${b.name}`] : [];
    }),
  );
  expect(tooClose).toEqual([]);
}

async function expectBarVisible(page: Page, play: string): Promise<void> {
  const button = page.getByRole('contentinfo').getByRole('button', { name: play, exact: true });
  await expect(button).toBeInViewport({ ratio: 1 });
}

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(fits).toBe(true);
}
