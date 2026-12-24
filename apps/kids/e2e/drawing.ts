import { expect, type Locator, type Page } from '@playwright/test';

export type Spot = [x: number, y: number];
type Finger = { id: number; at: Spot };

export const paperOf = (page: Page): Locator =>
  page.getByRole('img', { name: /^(Paper|Giấy vẽ): / });

/** A picture that is open and can be drawn on. */
export async function startPicture(page: Page, name: string): Promise<void> {
  await page.goto('/draw');
  await page.getByRole('button', { name, exact: true }).click();
  await expectReady(page);
}

export async function expectReady(page: Page): Promise<void> {
  await expect(paperOf(page)).toHaveCSS('pointer-events', 'auto');
}

/** What is painted, without the printed lines: every fourth point, as it looks on see-through paper. */
export async function readPaint(page: Page): Promise<Buffer> {
  const points = await page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    let text = '';
    for (let y = 0; y < canvas.height; y += 4) {
      for (let x = 0; x < canvas.width; x += 4) {
        const at = (y * canvas.width + x) * 4;
        const alpha = data[at + 3]!;
        for (const part of [data[at]!, data[at + 1]!, data[at + 2]!, 255]) {
          text += String.fromCharCode(Math.round((part * alpha) / 255));
        }
      }
    }
    return btoa(text);
  });
  return Buffer.from(points, 'base64');
}

/** Browsers read the same point back with a step of 1 more or less. */
export function expectSamePaint(first: Buffer, second: Buffer): void {
  expect(largestDifference(first, second)).toBeLessThanOrEqual(3);
}

export function expectOtherPaint(first: Buffer, second: Buffer): void {
  expect(largestDifference(first, second)).toBeGreaterThan(60);
}

/** Saved parts are WebP or PNG images, so single points may change a little, but not the picture. */
export function expectSavedPaint(stored: Buffer, drawn: Buffer): void {
  expect(averageDifference(stored, drawn)).toBeLessThan(0.5);
}

function largestDifference(first: Buffer, second: Buffer): number {
  return first.reduce((most, part, index) => Math.max(most, Math.abs(part - second[index]!)), 0);
}

function averageDifference(first: Buffer, second: Buffer): number {
  const sum = first.reduce((total, part, index) => total + Math.abs(part - second[index]!), 0);
  return sum / first.length;
}

/** Spots are shares of the paper: 0 to 1. */
export async function drawWithMouse(page: Page, ...spots: Spot[]): Promise<void> {
  const [start, ...rest] = await onScreen(page, spots);
  await page.mouse.move(...start!);
  await page.mouse.down();
  for (const spot of rest) await page.mouse.move(...spot, { steps: 8 });
  await page.mouse.up();
}

/** Real fingers, as Chrome gets them from a touch screen. Each step names all fingers that are down. */
export async function touch(page: Page, steps: Finger[][]): Promise<void> {
  const session = await page.context().newCDPSession(page);
  let before = 0;
  for (const fingers of steps) {
    const spots = await onScreen(
      page,
      fingers.map(({ at }) => at),
    );
    const type =
      fingers.length > before ? 'touchStart' : fingers.length < before ? 'touchEnd' : 'touchMove';
    await session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: fingers.map(({ id }, index) => ({
        id,
        x: spots[index]![0],
        y: spots[index]![1],
      })),
    });
    before = fingers.length;
  }
  await session.detach();
}

/** Chrome has no way to press a pen from outside, so the page gets the events itself. */
export async function drawWithPen(page: Page, ...spots: Spot[]): Promise<void> {
  const points = await onScreen(page, spots);
  await paperOf(page).evaluate((paper, way) => {
    const send = (type: string, [clientX, clientY]: [number, number]) =>
      paper.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerType: 'pen',
          pointerId: 77,
          pressure: type === 'pointerup' ? 0 : 0.6,
          clientX,
          clientY,
        }),
      );
    send('pointerdown', way[0]!);
    way.slice(1).forEach((point) => send('pointermove', point));
    send('pointerup', way.at(-1)!);
  }, points);
}

async function onScreen(page: Page, spots: readonly Spot[]): Promise<Spot[]> {
  const box = (await paperOf(page).boundingBox())!;
  return spots.map(([x, y]) => [box.x + x * box.width, box.y + y * box.height]);
}
