import { existsSync } from 'node:fs';
import { join } from 'node:path';

import type { Page } from '@playwright/test';

export const MEDIA_ROOT = process.env.Media__LocalRoot;

/** Hosting will join the API's packs and the kids app (M3-11); until then the test does. */
export async function servePublishedPacks(page: Page): Promise<{ online: boolean }> {
  const network = { online: true };
  // The service worker asks for pictures too, which a route of the page alone does not see.
  await page.context().route('**/packs/**', async (route) => {
    if (!network.online) return route.abort('internetdisconnected');
    const file = join(MEDIA_ROOT!, decodeURIComponent(new URL(route.request().url()).pathname));
    return existsSync(file) ? route.fulfill({ path: file }) : route.fallback();
  });
  return network;
}
