// The access token lives in memory only; it is never written to storage.
let accessToken: string | undefined;

export function getAccessToken(): string | undefined {
  return accessToken;
}

// The signed-in parent's id, read from the token's `sub` claim.
export function getAccountId(): string | undefined {
  const payload = accessToken?.split('.')[1];
  if (!payload) return undefined;
  try {
    const claims: unknown = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    const { sub } = claims as { sub?: unknown };
    return typeof sub === 'string' ? sub : undefined;
  } catch {
    return undefined;
  }
}

export function setAccessToken(token: string | undefined): void {
  accessToken = token;
}
