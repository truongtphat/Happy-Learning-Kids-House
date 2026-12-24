import { expect, test } from '@playwright/test';

import { expectNoViolations } from './axe';
import { openForChild } from './open-child';

const LANGUAGE_STORAGE_KEY = 'dreamylearn.language';
const LANGUAGES = ['en', 'vi'] as const;
const MY_PATH = { title: 'Weekend', lessonIds: ['math-count-01', 'lang-letters-01'] };
type Visitor = 'child' | 'noAccount' | 'passEnded';

const SCREENS: { name: string; path: string; visitor?: Visitor }[] = [
  { name: 'welcome', path: '/' },
  { name: 'map', path: '/map' },
  { name: 'island', path: '/island/language' },
  { name: 'my path', path: '/path' },
  { name: 'lesson in the forest', path: '/lesson/lang-letters-01' },
  { name: 'lesson underwater', path: '/lesson/math-count-01' },
  { name: 'rewards', path: '/rewards' },
  { name: 'Art corner', path: '/draw' },
  { name: 'drawing', path: '/draw/new/fish/a11y-drawing' },
  { name: 'time-up', path: '/time-up' },
  { name: 'parent gate', path: '/parent' },
  { name: 'demo lessons', path: '/try', visitor: 'noAccount' },
  { name: 'open device', path: '/open', visitor: 'noAccount' },
  { name: 'waiting', path: '/waiting', visitor: 'passEnded' },
  { name: 'renew', path: '/renew', visitor: 'passEnded' },
];

for (const language of LANGUAGES) {
  for (const screen of SCREENS) {
    test(`${screen.name} has no WCAG A/AA violations in ${language}`, async ({ page }) => {
      await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
        LANGUAGE_STORAGE_KEY,
        language,
      ] as const);
      const { path, visitor = 'child' } = screen;
      if (visitor === 'child') await openForChild(page, { path: MY_PATH });
      if (visitor === 'passEnded') await openForChild(page, { daysLeft: -1, pinHash: 'any' });
      if (visitor === 'noAccount') await page.goto('/');
      await page.goto(path);
      await expect(page).toHaveURL(path);
      await page.waitForLoadState('networkidle');

      await expectNoViolations(page);
    });
  }

  test(`the break has no WCAG A/AA violations in ${language}`, async ({ page }) => {
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
      LANGUAGE_STORAGE_KEY,
      language,
    ] as const);
    await openForChild(page);
    await page.evaluate(savePlayedMinutes, 15);
    await page.goto('/map');
    // The play time is counted every 10 seconds.
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 15_000 });
    await expectNoViolations(page);
  });
}

function savePlayedMinutes(minutes: number): void {
  const date = new Intl.DateTimeFormat('en-CA').format(new Date());
  localStorage.setItem(
    'dreamylearn.playTime',
    JSON.stringify({ date, playedSeconds: minutes * 60, lastBreakAtSeconds: 0 }),
  );
}
