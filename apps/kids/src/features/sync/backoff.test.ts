import { describe, expect, it } from 'vitest';

import { nextDelay } from './backoff';

describe('nextDelay', () => {
  it('doublesUntilTheCap', () => {
    expect(nextDelay(1)).toBe(30_000);
    expect(nextDelay(2)).toBe(60_000);
    expect(nextDelay(3)).toBe(120_000);
    for (let failures = 1; failures <= 20; failures += 1) {
      expect(nextDelay(failures)).toBeLessThanOrEqual(600_000);
    }
    expect(nextDelay(50)).toBe(600_000);
  });
});
