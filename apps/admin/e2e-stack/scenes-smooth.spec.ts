import { expect, test } from '@playwright/test';

import { boxOf, copyForest, handle } from './scene-editor';
import { REVIEWER, signIn } from './sign-in';

// Recording would be measured too, and a graphics driver can pause for half a second on its own.
test.use({ trace: 'off', video: 'off', launchOptions: { args: ['--disable-gpu'] } });
test.skip(({ viewport }) => viewport?.width !== 1366, 'The editor is made for a computer.');

test('dragging stays smooth on a slow computer', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await signIn(page, REVIEWER);
  await copyForest(page, `Slow ${Date.now() % 100_000}`);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const { x, y, width, height } = await boxOf(handle(page, 'bird'));
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.evaluate(() => {
    const delays: number[] = [];
    Object.assign(window, { dragDelays: delays });
    // From the move of the pointer to the next picture on the screen.
    window.addEventListener(
      'pointermove',
      ({ timeStamp }) => requestAnimationFrame(() => delays.push(performance.now() - timeStamp)),
      { capture: true },
    );
  });
  const end = Date.now() + 10_000;
  for (let step = 0; Date.now() < end; step += 1) {
    await page.mouse.move(
      x + width / 2 + 20 * Math.sin(step / 8),
      y + height / 2 - 30 * (1 + Math.cos(step / 8)),
    );
  }
  await page.mouse.up();
  const delays = await page.evaluate(
    () => (window as unknown as { dragDelays: number[] }).dragDelays,
  );
  delays.sort((a, b) => a - b);
  const slowest = delays[Math.floor(delays.length * 0.99)]!;
  testInfo.annotations.push({
    type: 'measured',
    description: `${delays.length} moves, 99 % within ${Math.round(slowest)} ms`,
  });
  expect(delays.length).toBeGreaterThan(100);
  expect(slowest).toBeLessThan(50);
});
