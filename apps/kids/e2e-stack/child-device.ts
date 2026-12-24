import { type Browser, type BrowserContextOptions, expect, type Page } from '@playwright/test';

const SYNC_PENDING = 'sync-pending';

/** Opens the pass of "Mai" on the Children tab, which the first device needs. */
export async function openPass(parent: Page, password: string): Promise<void> {
  await parent.getByRole('tab', { name: 'Children' }).click();
  await parent.getByRole('button', { name: 'Open for Mai' }).click();
  await parent.getByLabel('Your account password').fill(password);
  await parent.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(parent.getByText(/^Open until/)).toBeVisible();
  await parent.getByRole('button', { name: 'Other devices' }).click();
}

/** Opens a new device with a code from the parent. Close its context when done. */
export async function linkDevice(
  parent: Page,
  browser: Browser,
  baseURL: string | undefined,
  options: BrowserContextOptions = {},
): Promise<Page> {
  await parent.getByRole('button', { name: 'Add a device' }).click();
  await expect(parent.getByRole('img', { name: /QR code/ })).toBeVisible();
  const code = await parent.getByText(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/).innerText();

  const child = await (await browser.newContext({ baseURL, ...options })).newPage();
  await child.goto(`/open#${code.replace('-', '')}`);
  await expect(child).toHaveURL('/open');
  await child.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(child.getByRole('heading', { name: 'Your world' })).toBeVisible();
  return child;
}

export async function setTimeLimit(parent: Page, minutes: string): Promise<void> {
  await parent.getByRole('tab', { name: 'Settings' }).click();
  const saved = parent.waitForResponse('**/time-limit');
  await parent.getByLabel('Daily play time').selectOption(minutes);
  await saved;
  await expect(parent.getByText('Saved.')).toBeVisible();
}

/** Pretends the child has already played this long, as the play counter stores it. */
export async function playMinutes(child: Page, minutes: number, daysAgo = 0): Promise<void> {
  await child.evaluate(
    ([played, ago]) => {
      const childId = Object.keys(localStorage)
        .find((name) => name.startsWith('dreamylearn.timeLimit.'))!
        .split('.')
        .pop();
      const key = `dreamylearn.playDays.${childId}`;
      const day = new Date();
      day.setDate(day.getDate() - ago);
      const date = new Intl.DateTimeFormat('en-CA').format(day);
      const stored = JSON.parse(localStorage.getItem(key) ?? 'null') ?? {
        sourceId: crypto.randomUUID(),
        days: [],
      };
      const others = stored.days.filter((entry: { date: string }) => entry.date !== date);
      const days = [...others, { date, seconds: played * 60 }].sort((a, b) =>
        a.date.localeCompare(b.date),
      );
      localStorage.setItem(key, JSON.stringify({ ...stored, days }));
    },
    [minutes, daysAgo] as const,
  );
}

export async function syncOnReturn(child: Page): Promise<void> {
  await untilSyncSaved(child, () => child.reload());
}

// The app writes or removes the time limit last, so once the marker is gone the reply is saved.
async function untilSyncSaved(child: Page, action: () => Promise<unknown>): Promise<void> {
  const limitKey = await child.evaluate((marker) => {
    const key = Object.keys(localStorage).find((name) =>
      name.startsWith('dreamylearn.timeLimit.'),
    )!;
    localStorage.setItem(key, marker);
    return key;
  }, SYNC_PENDING);
  const synced = child.waitForResponse('**/device/sync');
  await action();
  await synced;
  await expect
    .poll(() => child.evaluate((key) => localStorage.getItem(key), limitKey))
    .not.toBe(SYNC_PENDING);
}
