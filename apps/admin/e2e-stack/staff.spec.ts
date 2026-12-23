import { expect, type Page, test } from '@playwright/test';

import { AUTHOR, REVIEWER, signIn } from './sign-in';

test('staff signs in, browses lessons, opens the editor and the other screens, signs out', async ({
  page,
}, testInfo) => {
  await signIn(page, REVIEWER);

  await page.getByRole('link', { name: 'Lessons' }).first().click();
  await expect(page.getByRole('heading', { name: 'Lessons' })).toBeVisible();
  // Each project drafts a different lesson so the two runs never collide; one with a draft has no button for it.
  await page
    .getByRole('row')
    .filter({ has: page.getByText('Published', { exact: true }) })
    .getByRole('link')
    .nth(testInfo.project.name === 'phone' ? 1 : 0)
    .click();
  await expect(page.getByRole('link', { name: 'Back to lessons' })).toBeVisible();

  await page.getByRole('button', { name: 'New draft' }).click();
  await expect(page.getByRole('heading', { name: 'Activities' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save draft' })).toBeVisible();
  await page.getByRole('button', { name: 'Advanced JSON' }).click();
  await expect(page.getByLabel('Lesson content (JSON)')).toBeVisible();
  await page.getByRole('button', { name: 'Form view' }).click();

  await page.getByRole('link', { name: 'Voices' }).click();
  await expect(page.getByRole('heading', { name: 'Voices' })).toBeVisible();
  await page.getByRole('link', { name: 'Media library' }).click();
  await expect(page.getByRole('heading', { name: 'Media library' })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible();
});

// Each project uses its own lesson so the two runs never collide.
const JOURNEY_LESSONS: Record<string, string> = { desktop: 'Animals', phone: 'Count to 10' };

test('an author fixes and sends a lesson, a second person publishes it', async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(240_000);
  const title = JOURNEY_LESSONS[testInfo.project.name] ?? 'Animals';
  const isDesktop = testInfo.project.name === 'desktop';
  const prompt = `Look closely (${testInfo.project.name})`;

  await signIn(page, AUTHOR);
  await openLesson(page, title);
  await page.getByRole('button', { name: 'New draft' }).click();
  await expect(page.getByText('Ready for review')).toBeVisible();

  await page.getByRole('navigation', { name: 'Activities' }).getByRole('button').nth(1).click();
  await page.getByLabel('Prompt (English)').fill(prompt);
  if (isDesktop) {
    const preview = page.frameLocator('iframe[title="Live preview"]');
    await expect(preview.getByRole('heading', { name: prompt })).toBeVisible();
  }

  const vietnamese = await page.getByLabel('Prompt (Vietnamese)').inputValue();
  await page.getByLabel('Prompt (Vietnamese)').fill('');
  const send = page.getByRole('button', { name: 'Submit for review' });
  await page.getByRole('button', { name: 'Activity 1 · Prompt: Vietnamese is missing' }).click();
  await expect(page.getByLabel('Prompt (Vietnamese)')).toBeFocused();
  await expect(send).toBeDisabled();
  await page.getByLabel('Prompt (Vietnamese)').fill(vietnamese);

  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Ready for review')).toBeVisible();
  await send.click();
  await expect(page.getByText('In review')).toBeVisible();
  await expect(page.getByLabel('Prompt (English)')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Approve and publish' })).toBeHidden();

  const reviewing = await browser.newContext({ viewport: page.viewportSize() });
  const reviewer = await reviewing.newPage();
  await signIn(reviewer, REVIEWER);
  await expect(reviewer.getByRole('heading', { name: /^Waiting for/ })).toBeVisible();
  await reviewer.getByRole('link', { name: new RegExp(`Review.*${escape(title)}`) }).click();
  await reviewer.getByRole('button', { name: 'Approve and publish' }).click();
  const dialog = reviewer.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Approve and publish' }).click();
  await expect(reviewer.getByRole('status').getByText('Published', { exact: true })).toBeVisible();

  await reviewer.getByRole('link', { name: 'Back to lessons' }).click();
  await reviewer.getByLabel('Find a lesson').fill(title);
  const row = reviewer.getByRole('row').filter({ has: reviewer.getByText(title, { exact: true }) });
  await expect(row).toContainText('Published');
  await reviewing.close();
});

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function openLesson(page: Page, title: string): Promise<void> {
  await page.getByRole('link', { name: 'Lessons' }).first().click();
  await page.getByLabel('Find a lesson').fill(title);
  await page.getByRole('link', { name: `Open: ${title}`, exact: true }).click();
}
