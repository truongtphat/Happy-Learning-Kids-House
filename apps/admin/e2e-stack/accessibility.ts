import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export const SIZES = [
  { width: 1366, height: 768 },
  { width: 1180, height: 820 },
  { width: 375, height: 667 },
];

/** Leaves the page at the last size. */
export async function checkEverySize(page: Page, screen: string): Promise<void> {
  await expect(page.locator('h1').first()).toBeVisible();
  // Best effort: with frames inside, the browser sometimes never reports a quiet network.
  await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
  for (const size of SIZES) {
    await page.setViewportSize(size);
    const place = `${screen} at ${size.width}×${size.height}`;
    // The lesson preview is the kids app; its own tests cover it.
    const results = await new AxeBuilder({ page })
      .exclude('iframe')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const found = results.violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`);
    expect(found, place).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `${place} scrolls sideways`).toBeLessThanOrEqual(0);
  }
}
