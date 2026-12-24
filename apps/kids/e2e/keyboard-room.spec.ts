import { expect, test } from '@playwright/test';

import { openLessonWith, readExamples } from './example-lesson';

// The service worker would fetch the lesson itself, past the changed one.
test.use({ serviceWorkers: 'block' });
test.skip(({ viewport }) => viewport?.width !== 1366, 'goes through the screens by itself');

const SCREENS = [
  { name: 'phone upright', width: 375, height: 667, keyboard: 300 },
  { name: 'phone sideways', width: 740, height: 360, keyboard: 180 },
  { name: 'iPad upright', width: 820, height: 1180, keyboard: 400 },
  { name: 'iPad sideways', width: 1180, height: 820, keyboard: 450 },
];

// A browser test has no real keyboard; the page only learns of one through this height.
for (const { name, width, height, keyboard } of SCREENS) {
  test(`${name}: question, field and button stay above the keyboard`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openLessonWith(page, [readExamples('short-answer')[0]!], 'vi');
    const field = page.getByRole('textbox');
    await field.fill('cá');
    await page.evaluate((visible) => {
      Object.defineProperty(window.visualViewport!, 'height', { get: () => visible });
      window.visualViewport!.dispatchEvent(new Event('resize'));
    }, height - keyboard);

    const button = page.getByRole('button', { name: 'Kiểm tra', exact: true });
    let bottom = 0;
    for (const part of [page.getByRole('heading', { level: 1 }), field, button]) {
      const box = (await part.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(bottom - 1);
      bottom = box.y + box.height;
    }
    expect(bottom).toBeLessThanOrEqual(height - keyboard);
    const area = page.locator('[data-activity-area]');
    expect(await area.evaluate((each) => each.scrollHeight - each.clientHeight)).toBeLessThan(2);
  });
}
