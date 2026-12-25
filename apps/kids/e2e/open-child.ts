import { expect, type Page, type Route } from '@playwright/test';

const CHILD_ID = 'e2e-child';
const DAY_MS = 86_400_000;

type ChildPath = { title: string; lessonIds: string[] };
type ChildOptions = { childId?: string; daysLeft?: number; pinHash?: string; path?: ChildPath };

/** Makes this browser a child's own device, as after opening it with a code from an adult. */
export async function openForChild(
  page: Page,
  { childId = CHILD_ID, daysLeft = 30, pinHash, path }: ChildOptions = {},
) {
  const endsAt = new Date(Date.now() + daysLeft * DAY_MS).toISOString();
  await page.context().route('**/device/sync', (route) => answerSync(route, endsAt, pinHash, path));
  await page.goto('/');
  const settings = {
    activeChildId: childId,
    linkedChildId: childId,
    [`access:${childId}`]: JSON.stringify({ endsAt, pinHash }),
    [`path:${childId}`]: JSON.stringify(path ?? null),
  };
  await expect(() => page.evaluate(saveSettings, settings)).toPass({ timeout: 10_000 });
}

function saveSettings(settings: Record<string, string>): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('dreamylearn');
    request.onerror = () => reject(request.error);
    // Only the app creates its database: too early here means trying again, not making an empty one.
    request.onupgradeneeded = () => request.transaction?.abort();
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('settings', 'readwrite');
      for (const [key, value] of Object.entries(settings)) {
        transaction.objectStore('settings').put({ key, value });
      }
      transaction.onerror = () => reject(transaction.error);
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
    };
  });
}

function answerSync(route: Route, endsAt: string, pinHash?: string, path?: ChildPath) {
  const now = new Date().toISOString();
  return route.fulfill({
    status: 200,
    contentType: 'application/json',
    headers: {
      'Access-Control-Allow-Origin': 'http://localhost:4173',
      'Access-Control-Allow-Credentials': 'true',
    },
    body: JSON.stringify({
      cursor: now,
      lessonProgress: [],
      rewards: [],
      rejected: [],
      access: { endsAt, serverTime: now, grownUpPinHash: pinHash ?? null, dailyLimitMinutes: 0 },
      playedElsewhere: { date: now.slice(0, 10), seconds: 0 },
      path: path ? { id: 'e2e-path', ...path } : null,
    }),
  });
}
