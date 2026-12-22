import { loadCounts, saveCounts } from './count-metric';
import { MAX_COUNTERS_PER_REQUEST, subtractCounts } from './metric-counters';

const MIN_INTERVAL_MS = 60_000;

let started = false;
let lastSentAt = -Infinity;
let sending = false;

/** Sends totals on start, when back online and when the app is shown or hidden, at most once a minute. */
export function startSendingMetrics(): void {
  if (started) return;
  started = true;
  const send = () => void sendMetrics();
  window.addEventListener('online', send);
  document.addEventListener('visibilitychange', send);
  send();
}

export async function sendMetrics(now: number = Date.now()): Promise<void> {
  const apiUrl = import.meta.env.VITE_API_URL;
  if (!apiUrl || !navigator.onLine || sending || now - lastSentAt < MIN_INTERVAL_MS) return;
  const counters = loadCounts().slice(0, MAX_COUNTERS_PER_REQUEST);
  if (counters.length === 0) return;

  sending = true;
  lastSentAt = now;
  try {
    // Not the shared API client: it adds the parent's token and cookie, which would identify the family.
    const response = await fetch(`${apiUrl}/metrics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      keepalive: true,
      body: JSON.stringify({ counters }),
    });
    // A 400 can never succeed later, so those totals are dropped too.
    if (response.ok || response.status === 400) {
      saveCounts(subtractCounts(loadCounts(), counters));
    }
  } catch {
    // Offline or server down: the totals stay for the next try.
  } finally {
    sending = false;
  }
}
