import { PROGRESS_RECORDED_EVENT } from '../progress/progress-store';
import { nextDelay } from './backoff';
import { runSync, type SyncOutcome } from './run-sync';

const MIN_INTERVAL_MS = 30_000;
const IDLE_FALLBACK_MS = 3_000;

let started = false;
let lastRunAt = 0;
let failureCount = 0;
let retryAt = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

// Starts the background sync once. Runs on start, when back online, when the app becomes visible
// and after a lesson completion. Never shows UI; failures are retried with backoff.
export function startSyncScheduler(): void {
  if (started) return;
  started = true;
  whenIdle(() => {
    window.addEventListener('online', requestRun);
    window.addEventListener(PROGRESS_RECORDED_EVENT, requestRun);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') requestRun();
    });
    requestRun();
  });
}

function whenIdle(callback: () => void): void {
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(callback, { timeout: IDLE_FALLBACK_MS });
  } else {
    setTimeout(callback, IDLE_FALLBACK_MS);
  }
}

function requestRun(): void {
  const earliest = Math.max(lastRunAt + MIN_INTERVAL_MS, retryAt);
  clearTimeout(timer);
  timer = setTimeout(() => void execute(), Math.max(0, earliest - Date.now()));
}

async function execute(): Promise<void> {
  timer = undefined;
  lastRunAt = Date.now();
  const outcome = await runSync();
  recordOutcome(outcome);
}

function recordOutcome(outcome: SyncOutcome): void {
  if (outcome === 'synced') {
    failureCount = 0;
    retryAt = 0;
    return;
  }
  if (outcome === 'retryLater') {
    failureCount += 1;
    retryAt = lastRunAt + nextDelay(failureCount);
    requestRun();
  }
}
