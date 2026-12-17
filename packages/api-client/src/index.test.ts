import { describe, expect, expectTypeOf, it, vi } from 'vitest';

import { createApiClient } from './index';
import type { paths } from './schema';

const baseUrl = 'https://api.example.test';

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function stubFetch() {
  return vi.fn<(request: Request) => Promise<Response>>(async () =>
    jsonResponse({ schemaVersion: 1, islands: [] }),
  );
}

describe('createApiClient', () => {
  it('addsTheBearerTokenWhenAvailable', async () => {
    const fetch = stubFetch();
    const client = createApiClient({ baseUrl, getAccessToken: () => 'abc', fetch });

    await client.GET('/catalog');

    const request = fetch.mock.calls[0]?.[0];
    expect(request?.headers.get('Authorization')).toBe('Bearer abc');
  });

  it('omitsTheAuthorizationHeaderWithoutAToken', async () => {
    const fetch = stubFetch();
    const client = createApiClient({ baseUrl, getAccessToken: () => null, fetch });

    await client.GET('/catalog');

    const request = fetch.mock.calls[0]?.[0];
    expect(request?.headers.has('Authorization')).toBe(false);
  });

  it('sendsCredentialsForTheRefreshCookie', async () => {
    const fetch = stubFetch();
    const client = createApiClient({ baseUrl, getAccessToken: () => undefined, fetch });

    await client.GET('/catalog');

    const request = fetch.mock.calls[0]?.[0];
    expect(request?.credentials).toBe('include');
  });

  it('typesTheCatalogResponse', () => {
    type CatalogBody = paths['/catalog']['get']['responses'][200]['content']['application/json'];
    expectTypeOf<CatalogBody>().toHaveProperty('islands');
  });
});
