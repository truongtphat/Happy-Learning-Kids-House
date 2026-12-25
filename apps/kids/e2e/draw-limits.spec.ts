import { expect, type Page, test } from '@playwright/test';

import {
  drawWithMouse,
  expectReady,
  expectSavedPaint,
  paperOf,
  readPaint,
  startPicture,
} from './drawing';
import { openForChild } from './open-child';

const CHILD_ID = 'e2e-child';

test.skip(({ viewport }) => viewport?.width !== 1366, 'runs once, on the desktop project');

test('at the time limit the stroke is finished and the drawing is safe', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 20, 16, 0) });
  await openForChild(page);
  await startPicture(page, 'Under the sea');
  await drawWithMouse(page, [0.2, 0.3], [0.5, 0.4]);

  const box = (await paperOf(page).boundingBox())!;
  await page.mouse.move(box.x + 100, box.y + 200);
  await page.mouse.down();
  await reachTheLimit(page);
  await page.clock.runFor(130_000);
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.mouse.move(box.x + 300, box.y + 220, { steps: 8 });
  await page.mouse.up();

  await page.clock.runFor(1_000);
  await expect(page.getByRole('dialog')).toContainText('Your drawing is safe');
  const drawn = await readPaint(page);
  await page.getByRole('button', { name: 'All put away' }).click();
  await expect(page).toHaveURL('/time-up');

  await page.clock.setSystemTime(new Date(2026, 11, 21, 9, 0));
  await page.goto('/draw');
  await page.getByRole('button', { name: /Under the sea\s+Keep coloring/ }).click();
  await expectReady(page);
  expectSavedPaint(await readPaint(page), drawn);
});

async function reachTheLimit(page: Page): Promise<void> {
  await page.evaluate(
    ([childId, seconds]) => {
      localStorage.setItem(`dreamylearn.timeLimit.${childId}`, '30');
      const date = new Intl.DateTimeFormat('en-CA').format(new Date());
      const days = { sourceId: '00000000-0000-4000-8000-000000000001', days: [{ date, seconds }] };
      localStorage.setItem(`dreamylearn.playDays.${childId}`, JSON.stringify(days));
    },
    [CHILD_ID, 31 * 60] as const,
  );
}
