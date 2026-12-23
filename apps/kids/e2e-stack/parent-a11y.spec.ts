import { expect, test } from '@playwright/test';

import { expectNoViolations } from '../e2e/axe';
import en from '../src/locales/en.json' with { type: 'json' };
import vi from '../src/locales/vi.json' with { type: 'json' };
import { signUpWithChild } from './sign-up';

test('paths and progress have no WCAG A/AA violations in English and Vietnamese', async ({
  page,
}) => {
  await signUpWithChild(page);
  for (const texts of [en, vi]) {
    if (texts === vi) {
      await page.getByRole('tab', { name: en.parentTabs.settings }).click();
      await page.getByLabel(en.settings.language, { exact: true }).selectOption('vi');
    }
    await page.getByRole('tab', { name: texts.parentTabs.paths }).click();
    await page.getByRole('button', { name: texts.paths.new }).click();
    await page.getByRole('searchbox').fill('dem');
    await page
      .getByRole('button', { name: `${texts.paths.add}: ` })
      .first()
      .click();
    await page.getByLabel(texts.paths.name).fill('Weekend');
    await expectNoViolations(page);

    await page.getByRole('tab', { name: texts.parentTabs.progress }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectNoViolations(page);
    await page.getByRole('button', { name: texts.children.cancel }).last().click();
    await page.getByRole('button', { name: texts.children.save }).click();
    await expect(page.getByRole('heading', { name: 'Weekend' }).first()).toBeVisible();
    await expectNoViolations(page);

    await page.getByRole('tab', { name: texts.parentTabs.progress }).click();
    await expect(page.getByText(texts.dashboard.last4Weeks)).toBeVisible();
    await expectNoViolations(page);
  }
});
