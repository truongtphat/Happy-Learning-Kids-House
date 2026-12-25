import { expect, type Page } from '@playwright/test';

const SCREENS = [
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
  { width: 1366, height: 768 },
  // Phones held sideways.
  { width: 667, height: 375 },
  { width: 740, height: 360 },
  { width: 844, height: 390 },
];
const MIN_TARGET_PX = 56;
// Linux rounds every letter up to whole pixels. The extra spacing makes a word that only just fits
// fail on every system; elsewhere it is larger, to stand in for that rounding.
const WIDER_FONT_SPACING = process.platform === 'linux' ? '0.04em' : '0.07em';

/** A child must see every answer and the bottom bar at once: nothing to scroll, cut off or too small. */
export async function expectFitsEveryScreen(page: Page, where: string): Promise<void> {
  await expect(page.locator('[data-activity-area]').locator('button, input').first()).toBeVisible();
  const original = page.viewportSize();
  const problems: string[] = [];
  await setLetterSpacing(page, WIDER_FONT_SPACING);
  for (const screen of SCREENS) {
    await page.setViewportSize(screen);
    await page.evaluate(untilPainted);
    const found = await page.evaluate(findLayoutProblems, MIN_TARGET_PX);
    problems.push(
      ...found.map((problem) => `${where} ${screen.width}x${screen.height}: ${problem}`),
    );
  }
  await setLetterSpacing(page, '');
  if (original) await page.setViewportSize(original);
  expect(problems).toEqual([]);
}

async function setLetterSpacing(page: Page, spacing: string): Promise<void> {
  await page.evaluate((value) => {
    document.body.style.letterSpacing = value;
  }, spacing);
}

// The lesson arranges itself while the browser draws; two frames later the screen is what a child sees.
async function untilPainted(): Promise<void> {
  for (let frame = 0; frame < 2; frame++)
    await new Promise((resolve) => requestAnimationFrame(resolve));
}

async function findLayoutProblems(minTarget: number): Promise<string[]> {
  // A fixed list: the scene's pictures may join while the others are still loading.
  const images = [...document.images];
  // All at the same moment: Nunu may change the pose while another picture loads. A missing one is complete, but empty.
  do await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
  while (images.some((image) => !image.complete));
  const problems: string[] = [];
  for (const image of images) {
    if (image.naturalWidth === 0) problems.push(`picture ${image.src} does not show`);
  }
  const area = document.querySelector('[data-activity-area]')!;
  if (area.scrollHeight > area.clientHeight + 1)
    problems.push(`scrolls ${area.scrollHeight - area.clientHeight} px`);
  if (area.scrollWidth > area.clientWidth + 1) problems.push('wider than the screen');
  const card = document.querySelector('[data-lesson-card] > :first-child')?.getBoundingClientRect();
  const nunu = document.querySelector('[data-nunu]')?.getBoundingClientRect();
  if (card && nunu) {
    if (nunu.right > card.left + 1 && nunu.top < card.bottom - 1)
      problems.push('Nunu is on the card');
    if (nunu.height < 80) problems.push(`Nunu is only ${Math.round(nunu.height)} px high`);
  }
  if (document.documentElement.scrollHeight > window.innerHeight + 1) problems.push('page scrolls');
  for (const label of area.querySelectorAll('span')) {
    const text = label.firstChild;
    if (text?.nodeType !== Node.TEXT_NODE || !/^[\p{L}\p{N}]+$/u.test(text.textContent ?? ''))
      continue;
    const range = document.createRange();
    range.selectNodeContents(text);
    const lines = new Set([...range.getClientRects()].map((line) => Math.round(line.top)));
    if (lines.size > 1) problems.push(`"${text.textContent}" is broken over ${lines.size} lines`);
  }
  for (const button of document.querySelectorAll<HTMLElement>('main button, main input')) {
    const name = button.getAttribute('aria-label') ?? button.textContent;
    const box = button.getBoundingClientRect();
    if (box.top < 0 || box.left < 0 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1)
      problems.push(`"${name}" is outside the screen`);
    if (box.width < minTarget - 0.5 || box.height < minTarget - 0.5)
      problems.push(`"${name}" is ${Math.round(box.width)}x${Math.round(box.height)}`);
    if (button.scrollWidth > button.clientWidth + 9) problems.push(`"${name}" text is cut off`);
  }
  return problems;
}
