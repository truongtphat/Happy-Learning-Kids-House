import { type BrowserContext, expect, test } from '@playwright/test';

import { OTHER_ORIGIN, STUDIO_ORIGIN } from '../playwright.config';

type EmbeddedPath = '/preview' | '/' | '/map';

test.skip(({ viewport }) => viewport?.width !== 1366, 'Headers are the same on every screen size.');

test('only the Studio can embed the preview, and nobody the rest', async ({ context, page }) => {
  // With the service worker installed, which answers most pages from its own storage.
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));

  expect(await canEmbed(context, STUDIO_ORIGIN, '/preview')).toBe(true);
  expect(await canEmbed(context, STUDIO_ORIGIN, '/')).toBe(false);
  expect(await canEmbed(context, STUDIO_ORIGIN, '/map')).toBe(false);
  expect(await canEmbed(context, OTHER_ORIGIN, '/preview')).toBe(false);
  expect(await canEmbed(context, OTHER_ORIGIN, '/')).toBe(false);
});

async function canEmbed(
  context: BrowserContext,
  origin: string,
  path: EmbeddedPath,
): Promise<boolean> {
  const page = await context.newPage();
  await page.goto(`${origin}${path}`);
  await page.waitForLoadState('networkidle');
  // A refused page is replaced by the browser's own error page.
  const frame = page.frames().find((candidate) => candidate !== page.mainFrame());
  const embedded = frame?.url() === `http://localhost:4173${path}`;
  await page.close();
  return embedded;
}
