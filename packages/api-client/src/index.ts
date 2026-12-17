import createFetchClient, { type Middleware } from 'openapi-fetch';

import type { paths } from './schema';

export type { components, paths } from './schema';

export interface ApiClientOptions {
  baseUrl: string;
  getAccessToken: () => string | null | undefined;
  fetch?: (request: Request) => Promise<Response>;
}

export function createApiClient({ baseUrl, getAccessToken, fetch }: ApiClientOptions) {
  const client = createFetchClient<paths>({ baseUrl, credentials: 'include', fetch });
  client.use(bearerTokenMiddleware(getAccessToken));
  return client;
}

export type ApiClient = ReturnType<typeof createApiClient>;

function bearerTokenMiddleware(getAccessToken: () => string | null | undefined): Middleware {
  return {
    onRequest({ request }) {
      const token = getAccessToken();
      if (token) {
        request.headers.set('Authorization', `Bearer ${token}`);
      }
      return request;
    },
  };
}
