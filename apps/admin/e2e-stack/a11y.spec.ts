import { expect, type Page, test } from '@playwright/test';

import { checkEverySize, SIZES } from './accessibility';
import { REVIEWER, signIn } from './sign-in';

const LANGUAGE_STORAGE_KEY = 'dreamylearn.language';

// The embedded kids app would install its own, and the network then never counts as quiet.
test.use({ serviceWorkers: 'block' });
test.skip(({ viewport }) => viewport?.width !== 1366, 'This test sets every screen size itself.');

for (const language of ['en', 'vi'] as const) {
  test(`every Studio screen has no WCAG A/AA violations in ${language}`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.goto('/sign-in');
    await setLanguage(page, language);
    await checkEverySize(page, 'sign-in');

    await setLanguage(page, 'en');
    await signIn(page, REVIEWER);
    await setLanguage(page, language);
    await checkEverySize(page, 'home');

    for (const [name, path] of [
      ['media', '/media'],
      ['voices', '/voices'],
      ['art corner', '/art-corner'],
      ['scenes', '/scenes'],
      ['new lesson', '/lessons/new'],
      ['inbox', '/inbox'],
      ['connected tools', '/ai-access'],
      ['people', '/ai-access/people'],
      ['guests', '/ai-access/guests'],
      ['usage', '/ai-access/usage'],
      ['security log', '/ai-access/log'],
      ['sign-in safety', '/sign-in-safety'],
      ['request access', '/request-access'],
      ['lessons', '/lessons'],
    ] as const) {
      await page.goto(path);
      // Shows every part of the form.
      if (path === '/lessons/new') {
        await page.getByRole('radio').nth(1).check();
        await page.getByRole('radio').last().check();
      }
      await checkEverySize(page, name);
      if (path === '/art-corner') {
        await page.locator('main [role=group] button').last().click();
        await expect(page.locator('input[type=color]').first()).toBeVisible();
        await checkEverySize(page, 'art corner, crayons');
      }
      if (path === '/scenes') {
        await page.locator('main button').first().click();
        await expect(page.getByRole('dialog').getByRole('radio').first()).toBeVisible();
        await checkEverySize(page, 'scenes, new scene');
        await page.keyboard.press('Escape');
        // Not a copy from another test, where friends may lie on each other.
        await page
          .getByRole('listitem', { name: /^(Forest|Khu rừng)$/ })
          .getByRole('link')
          .click();
        await expect(page.locator('[data-friend-handle]').first()).toBeVisible();
        await checkEverySize(page, 'scene editor');
        await page.setViewportSize(SIZES[0]!);
        await page.locator('header button').last().click();
        await expect(page.getByRole('dialog').locator('button').last()).toBeEnabled();
        await checkEverySize(page, 'scene editor, publishing');
      }
    }

    await page.locator('tbody a').nth(4).click();
    await expect(page.locator('ol button').first()).toBeVisible();
    await checkEverySize(page, 'editor, lesson details');
    await page.locator('ol button').nth(1).click();
    await page.locator('details summary').first().click();
    await checkEverySize(page, 'editor, activity');
    await page.goto(new URL('..', `${page.url()}/`).pathname.replace(/\/versions\/$/, ''));
    await checkEverySize(page, 'versions');
  });
}

async function setLanguage(page: Page, language: string): Promise<void> {
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
    LANGUAGE_STORAGE_KEY,
    language,
  ] as const);
  await page.reload();
}
