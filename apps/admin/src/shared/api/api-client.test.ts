import { afterEach, describe, expect, it, vi } from 'vitest';

describe('getApiClient', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('answers with status 0 when the connection is lost', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.test');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const { getApiClient } = await import('./api-client');

    const { data, response } = await getApiClient().GET('/staff/lessons');

    expect(data).toBeUndefined();
    expect(response.status).toBe(0);
  });
});
