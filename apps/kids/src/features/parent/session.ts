import { useSyncExternalStore } from 'react';

import { getApiClient } from '../../shared/api/api-client';
import { describeApiError, type ErrorNamespace } from '../../shared/api/error-codes';
import { readProblemCodes } from '../../shared/api/problem';
import { CONSENT_VERSION } from './consent-version';
import { setAccessToken } from './session-token';

export type SessionState = { status: 'unknown' } | { status: 'signedOut' } | { status: 'signedIn' };

export type SessionResult = { ok: true } | { ok: false; errorKey: string };

type Listener = () => void;

const SUPERSEDED = 'refresh_superseded';
const OTHER_TAB_MS = 300;

let state: SessionState = { status: 'unknown' };
let pendingRestore: Promise<void> | undefined;
const listeners = new Set<Listener>();

function setState(next: SessionState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSession(): SessionState {
  return useSyncExternalStore(subscribe, getSessionState);
}

export function getSessionState(): SessionState {
  return state;
}

function failure(status: number, error: unknown, namespace: ErrorNamespace): SessionResult {
  return { ok: false, errorKey: describeApiError(status, readProblemCodes(error), namespace) };
}

export async function login(email: string, password: string): Promise<SessionResult> {
  const { data, error, response } = await getApiClient().POST('/auth/login', {
    body: { email, password },
  });
  if (!data) return failure(response?.status ?? 0, error, 'account');
  return signIn(data.accessToken);
}

export async function register(
  email: string,
  password: string,
  uiLocale: string,
  consent: boolean,
): Promise<SessionResult> {
  const { data, error, response } = await getApiClient().POST('/auth/register', {
    body: { email, password, uiLocale, consent, consentVersion: CONSENT_VERSION },
  });
  if (!data) return failure(response?.status ?? 0, error, 'account');
  return signIn(data.accessToken);
}

function signIn(accessToken: string): SessionResult {
  setAccessToken(accessToken);
  setState({ status: 'signedIn' });
  return { ok: true };
}

export async function logout(): Promise<void> {
  try {
    await getApiClient().POST('/auth/logout');
  } finally {
    setAccessToken(undefined);
    setState({ status: 'signedOut' });
  }
}

// Two tabs share one cookie. If the other tab refreshed first, its new cookie works a moment later.
async function refreshOnceMoreAfterOtherTab() {
  const first = await getApiClient().POST('/auth/refresh');
  if (!readProblemCodes(first.error)?.includes(SUPERSEDED)) return first;
  await new Promise((resolve) => setTimeout(resolve, OTHER_TAB_MS));
  return getApiClient().POST('/auth/refresh');
}

async function refreshSession(): Promise<void> {
  const { data, response } = await refreshOnceMoreAfterOtherTab();
  if (!data || response.status === 401) {
    setAccessToken(undefined);
    setState({ status: 'signedOut' });
    return;
  }
  signIn(data.accessToken);
}

// Called when /parent opens and once after a 401: refreshes the in-memory token from the HttpOnly cookie.
// Concurrent calls share one refresh, because refresh tokens rotate.
export function restore(): Promise<void> {
  pendingRestore ??= refreshSession().finally(() => {
    pendingRestore = undefined;
  });
  return pendingRestore;
}

// Runs a signed-in call; on 401 restores the session once and retries once.
export async function withSession<T extends { response: Response }>(
  call: () => Promise<T>,
): Promise<T> {
  const first = await call();
  if (first.response.status !== 401) return first;
  await restore();
  if (state.status !== 'signedIn') return first;
  return call();
}

// For calls that check the password: a wrong password is also a 401 and must not be tried twice.
export async function withPassword<T extends { error?: unknown; response: Response }>(
  call: () => Promise<T>,
): Promise<T> {
  const first = await call();
  if (first.response.status !== 401) return first;
  if (readProblemCodes(first.error)?.includes('invalid_credentials')) return first;
  await restore();
  if (state.status !== 'signedIn') return first;
  return call();
}

export function resetSessionForTests(): void {
  pendingRestore = undefined;
  setAccessToken(undefined);
  setState({ status: 'unknown' });
}
