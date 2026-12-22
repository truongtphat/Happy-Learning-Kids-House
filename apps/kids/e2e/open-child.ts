import { expect, type Page, type Route } from '@playwright/test';

const CHILD_ID = 'e2e-child';
const DAY_MS = 86_400_000;

type ChildOptions = { daysLeft?: number; pinHash?: string };

/** Makes this browser a child's own device, as after opening it with a code from an adult. */
export async function openForChild(page: Page, { daysLeft = 30, pinHash }: ChildOptions = {}) {
  const endsAt = new Date(Date.now() + daysLeft * DAY_MS).toISOString();
  await page.context().route('**/device/sync', (route) => answerSync(route, endsAt, pinHash));
  await page.goto('/');
  const settings = {
    activeChildId: CHILD_ID,
    linkedChildId: CHILD_ID,
    [`access:${CHILD_ID}`]: JSON.stringify({ endsAt, pinHash }),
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

function answerSync(route: Route, endsAt: string, pinHash?: string) {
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
    }),
  });
}
