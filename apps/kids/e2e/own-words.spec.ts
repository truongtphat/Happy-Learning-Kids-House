import { expect, type Page, test } from '@playwright/test';

import { openLessonWith, readExamples } from './example-lesson';
import { isOwnWords, solveActivity } from './solve';

const SECRET = 'Rex lives at number 9';

// The service worker would fetch the lesson itself, past the changed one.
test.use({ serviceWorkers: 'block' });
test.skip(({ viewport }) => viewport?.width !== 1366, 'runs once, on the computer');

/** Everything the browser keeps for the app, as one text. */
async function readStorage(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const found: unknown[] = [{ ...localStorage }, { ...sessionStorage }, document.cookie];
    const finished = <T>(request: IDBRequest<T>) =>
      new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    for (const { name } of await indexedDB.databases()) {
      const database = await finished(indexedDB.open(name!));
      for (const store of database.objectStoreNames)
        found.push(store, await finished(database.transaction(store).objectStore(store).getAll()));
      database.close();
    }
    return JSON.stringify(found);
  });
}

test('own words leave no trace in storage, requests, logs or the address', async ({ page }) => {
  const seen: string[] = [];
  page.on('request', (request) => seen.push(request.url(), request.postData() ?? ''));
  page.on('console', (message) => seen.push(message.text()));

  const ownWords = readExamples('short-answer').find(isOwnWords)!;
  const counted = { ...readExamples('tap-choice')[0]!, id: 'counted' };
  await openLessonWith(page, [ownWords, counted], 'en');
  await page.getByRole('textbox').fill(SECRET);
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Thank you for telling me!');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await solveActivity(page, counted);
  await expect(page.getByRole('heading', { name: 'You did it!' })).toBeVisible();

  const stored = await readStorage(page);
  // The lesson itself is there, so the search looks in the right place.
  expect(stored).toContain('"activityId":"counted"');
  expect(stored).not.toContain('Rex');
  expect(stored).not.toContain(`"activityId":"${ownWords.id}"`);
  expect([...seen, page.url()].join('\n')).not.toContain('Rex');
});
