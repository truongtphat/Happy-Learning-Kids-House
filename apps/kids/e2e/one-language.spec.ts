import { expect, type Page, test } from '@playwright/test';

import { openForChild } from './open-child';
import { readLessonVersion, readSeedLesson, solveActivity, textIn } from './solve';

const CASES = [
  { child: 'vi', lessonId: 'lang-letters-01', taught: 'en', path: undefined },
  { child: 'en', lessonId: 'viet-letters-01', taught: 'vi', path: 'Tiếng Việt' },
] as const;

for (const { child, lessonId, taught, path } of CASES) {
  test(`a child using ${child} plays a lesson that teaches ${taught}, offline`, async ({
    page,
    context,
  }) => {
    await page.addInitScript(
      (language) => localStorage.setItem('dreamylearn.language', language),
      child,
    );
    await openForChild(page);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.goto('/island/language');
    if (path) await page.getByRole('button', { name: path, exact: true }).click();
    await expect.poll(() => isDownloaded(page, lessonId), { timeout: 20_000 }).toBe(true);

    await context.setOffline(true);
    await page.goto(`/lesson/${lessonId}`);
    for (const activity of readSeedLesson(lessonId).activities) {
      const question = page.getByRole('heading', { level: 1 });
      await expect(question).toHaveText(textIn(activity.prompt, taught));
      await expect(question).toHaveAttribute('lang', taught);
      const praise = page.getByRole('status').getByText(textIn(activity.feedback.correct, taught));
      await solveActivity(page, activity, child, undefined, taught, () =>
        expect(praise).toHaveAttribute('lang', taught),
      );
    }
    await expect(
      page.getByRole('heading', { name: child === 'vi' ? 'Con làm được rồi!' : 'You did it!' }),
    ).toBeVisible();
  });
}

/** The island downloads its next lesson ahead: the lesson and every picture in it. */
async function isDownloaded(page: Page, lessonId: string): Promise<boolean> {
  const version = readLessonVersion(lessonId);
  const pictures = JSON.stringify(readSeedLesson(lessonId)).match(/[\w-]+\.webp/g) ?? [];
  return page.evaluate(
    async (paths) => {
      const cache = await caches.open('dl-packs-v1');
      const found = await Promise.all(paths.map((path) => cache.match(path)));
      return found.every(Boolean);
    },
    ['lesson.json', ...pictures].map((file) => `/packs/${lessonId}/v${version}/${file}`),
  );
}
