import { type ApiClient, createApiClient } from '@dreamylearn/api-client';

import { getAccessToken } from '../../features/parent/session-token';

let client: ApiClient | undefined;

// Without VITE_API_URL every call fails as a network error, so the parent area shows a message instead of crashing.
function unconfiguredFetch(): Promise<Response> {
  return Promise.reject(new TypeError('VITE_API_URL is not set'));
}

export function getApiClient(): ApiClient {
  const baseUrl = import.meta.env.VITE_API_URL ?? '';
  client ??= createApiClient({
    baseUrl,
    getAccessToken,
    fetch: baseUrl ? undefined : unconfiguredFetch,
  });
  return client;
}
