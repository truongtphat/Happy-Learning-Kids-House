const BASE_DELAY_MS = 30_000;
const MAX_DELAY_MS = 600_000;

// Delay before the next attempt after `failureCount` consecutive failures: 30 s, 1 min, 2 min, … capped at 10 min.
export function nextDelay(failureCount: number): number {
  if (failureCount <= 0) return 0;
  return Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** (failureCount - 1));
}
