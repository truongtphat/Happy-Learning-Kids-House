import { expect, test } from '@playwright/test';

import { drawWithMouse, expectReady, type Spot } from '../e2e/drawing';
import { openForChild } from '../e2e/open-child';
import en from '../src/locales/en.json' with { type: 'json' };
import vi from '../src/locales/vi.json' with { type: 'json' };

const LOOK_MS = 1_200;
const TEXTS = { en, vi };
const FISH = { en: 'Under the sea', vi: 'Dưới biển' };

/** Back and forth between two sides, like a child filling a shape. */
function scribble(left: number, right: number, top: number, bottom: number): Spot[] {
  const rows = 9;
  return Array.from({ length: rows }, (_, row) => [
    row % 2 ? right : left,
    top + ((bottom - top) * row) / (rows - 1),
  ]);
}

for (const language of ['en', 'vi'] as const) {
  test(`art corner ${language}`, async ({ page }) => {
    const texts = TEXTS[language].draw;
    const press = (name: string) => page.getByRole('button', { name, exact: true }).click();
    const color = (name: string) => page.getByRole('radio', { name, exact: true }).click();
    const look = () => page.waitForTimeout(LOOK_MS);

    await page.addInitScript(
      (chosen) => localStorage.setItem('dreamylearn.language', chosen),
      language,
    );
    await openForChild(page);
    await page.goto('/map');
    await look();
    await page.getByRole('button', { name: TEXTS[language].map.art, exact: true }).click();
    await expect(page.getByRole('heading', { name: texts.title })).toBeVisible();
    await look();
    await press(FISH[language]);
    await expectReady(page);

    await color(texts.colors.orange);
    await drawWithMouse(page, ...scribble(0.3, 0.62, 0.36, 0.6));
    await color(texts.colors.skyBlue);
    await drawWithMouse(page, ...scribble(0.08, 0.92, 0.08, 0.24));
    await look();
    await press(texts.undo);
    await look();
    await press(texts.redo);
    await press(texts.zoomIn);
    await look();
    await press(texts.zoomOut);
    await look();

    await press(TEXTS[language].nav.back);
    await expect(page.getByRole('heading', { name: texts.mine })).toBeVisible();
    await page.getByRole('button', { name: texts.continue }).scrollIntoViewIfNeeded();
    await look();
    await look();
  });
}
