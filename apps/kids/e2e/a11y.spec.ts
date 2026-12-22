import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { openForChild } from './open-child';

const LANGUAGE_STORAGE_KEY = 'dreamylearn.language';
const LANGUAGES = ['en', 'vi'] as const;
type Visitor = 'child' | 'noAccount' | 'passEnded';

const SCREENS: { name: string; path: string; visitor?: Visitor }[] = [
  { name: 'welcome', path: '/' },
  { name: 'map', path: '/map' },
  { name: 'island', path: '/island/language' },
  { name: 'lesson', path: '/lesson/lang-letters-01' },
  { name: 'rewards', path: '/rewards' },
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
      if (visitor === 'child') await openForChild(page);
      if (visitor === 'passEnded') await openForChild(page, { daysLeft: -1, pinHash: 'any' });
      if (visitor === 'noAccount') await page.goto('/');
      await page.goto(path);
      await expect(page).toHaveURL(path);
      await page.waitForLoadState('networkidle');

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      expect(
        results.violations.flatMap((violation) =>
          violation.nodes.map((node) => `${violation.id}: ${node.target.join(' ')}`),
        ),
      ).toEqual([]);
    });
  }
}
