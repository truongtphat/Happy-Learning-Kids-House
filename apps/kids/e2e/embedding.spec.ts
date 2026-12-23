import { createServer, type Server } from 'node:http';

import { type BrowserContext, expect, test } from '@playwright/test';

import { STUDIO_ORIGIN } from '../playwright.config';

const OTHER_ORIGIN = 'http://localhost:4175';
const EMBEDDED_PATHS = ['/preview', '/', '/map'] as const;
type EmbeddedPath = (typeof EMBEDDED_PATHS)[number];

test.skip(({ viewport }) => viewport?.width !== 1366, 'Headers are the same on every screen size.');

const sites: Server[] = [];

test.beforeAll(async ({ viewport }) => {
  if (viewport?.width !== 1366) return;
  sites.push(await serveSiteWithFrame(STUDIO_ORIGIN), await serveSiteWithFrame(OTHER_ORIGIN));
});

test.afterAll(() => sites.forEach((site) => site.close()));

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

/** A real local site: browsers treat a page faked by the test differently from one that is served. */
function serveSiteWithFrame(origin: string): Promise<Server> {
  const server = createServer((request, response) => {
    response.setHeader('Content-Type', 'text/html');
    const path = EMBEDDED_PATHS.find((candidate) => candidate === request.url);
    response.end(path ? `<iframe src="http://localhost:4173${path}"></iframe>` : '');
  });
  return new Promise((resolve) => {
    server.listen(Number(new URL(origin).port), 'localhost', () => resolve(server));
  });
}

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
