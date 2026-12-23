import { type ApiClient, createApiClient } from '@dreamylearn/api-client';

import { getAccessToken } from '../../features/session/session-token';

let client: ApiClient | undefined;

// A lost connection becomes a response with status 0, so screens show a message instead of waiting forever.
async function fetchOrOffline(request: Request): Promise<Response> {
  try {
    return await fetch(request);
  } catch {
    return Response.error();
  }
}

// Without VITE_API_URL every call counts as a lost connection.
async function unconfiguredFetch(): Promise<Response> {
  return Response.error();
}

export function getApiClient(): ApiClient {
  const baseUrl = import.meta.env.VITE_API_URL ?? '';
  client ??= createApiClient({
    baseUrl,
    getAccessToken,
    fetch: baseUrl ? fetchOrOffline : unconfiguredFetch,
  });
  return client;
}
