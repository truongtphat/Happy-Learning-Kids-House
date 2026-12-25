import { expect, type Locator, type Page } from '@playwright/test';

export type Box = { x: number; y: number; width: number; height: number };

export const handle = (page: Page, name: string) =>
  page.getByRole('button', { name: new RegExp(`^${name}.*, friend \\d of \\d`) });

export async function boxOf(locator: Locator): Promise<Box> {
  await expect(locator).toBeVisible();
  return (await locator.boundingBox())!;
}

/** A scene of its own for a test, so that no run disturbs another. */
export async function copyForest(page: Page, name: string): Promise<void> {
  await page.goto('/scenes');
  await page
    .getByRole('listitem', { name: 'Forest' })
    .first()
    .getByRole('button', { name: 'Copy' })
    .click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name (English)').fill(name);
  await dialog.getByLabel('Name (Vietnamese)').fill(name);
  await dialog.getByRole('button', { name: 'Create' }).click();
  await expect(handle(page, 'bird')).toBeVisible();
}
