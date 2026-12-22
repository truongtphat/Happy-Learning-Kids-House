import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { countMetric, loadCounts } from './count-metric';

const fetchMock = vi.fn<typeof fetch>();
let sendMetrics: (now?: number) => Promise<void>;

beforeEach(async () => {
  vi.stubEnv('VITE_API_URL', 'https://api.test');
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
  // Fresh module state: the once-a-minute limit is kept in the module.
  vi.resetModules();
  ({ sendMetrics } = await import('./send-metrics'));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockReset();
});

describe('sendMetrics', () => {
  it('sends only anonymous fields, without cookies or a token', async () => {
    countMetric({ name: 'activity_retry', bucket: 'sequence' });
    await sendMetrics();

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.test/metrics');
    expect(init?.credentials).toBe('omit');
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' });
    const body = JSON.parse(String(init?.body)) as { counters: object[] };
    expect(Object.keys(body)).toEqual(['counters']);
    expect(Object.keys(body.counters[0]!).sort()).toEqual([
      'bucket',
      'count',
      'day',
      'device',
      'name',
    ]);
    expect(loadCounts()).toEqual([]);
  });

  it('sends at most once a minute', async () => {
    countMetric({ name: 'lesson_start' });
    await sendMetrics(1_000_000);
    countMetric({ name: 'lesson_start' });
    await sendMetrics(1_059_999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await sendMetrics(1_060_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('keeps the totals when the network or server fails', async () => {
    countMetric({ name: 'lesson_start' });
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    await sendMetrics(1_000_000);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    await sendMetrics(2_000_000);
    expect(loadCounts()).toHaveLength(1);
  });

  it('drops totals the server will never accept', async () => {
    countMetric({ name: 'lesson_start' });
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 400 }));
    await sendMetrics();
    expect(loadCounts()).toEqual([]);
  });

  it('sends nothing offline, without an API or without totals', async () => {
    await sendMetrics();
    countMetric({ name: 'lesson_start' });
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValueOnce(false);
    await sendMetrics();
    vi.stubEnv('VITE_API_URL', '');
    await sendMetrics();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
