import { useSyncExternalStore } from 'react';

import { getApiClient } from '../../shared/api/api-client';
import { describeApiError } from '../../shared/api/error-codes';
import { readProblemCodes } from '../../shared/api/problem';
import { setAccessToken } from './session-token';

export type SessionState =
  | { status: 'unknown' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; role: string; accessState?: string };

type Failure = { ok: false; errorKey: string };
export type SessionResult = { ok: true } | Failure;

/** `next`: the password was right, and this is still missing. */
export type LoginResult = { ok: true; next?: { step: 'code' | 'setup'; ticket: string } } | Failure;

export const TICKET_ENDED = 'errors.ticket_not_valid';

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

export function failure(status: number, error: unknown): Failure {
  return { ok: false, errorKey: describeApiError(status, readProblemCodes(error)) };
}

function signOutLocally() {
  setAccessToken(undefined);
  setState({ status: 'signedOut' });
}

// A lost connection says nothing about the session, and signing out would drop unsaved edits.
function keepsSession(response: Response | undefined): boolean {
  return state.status === 'signedIn' && response?.status === 0;
}

// The server is the authority on roles; the client only shows what /staff/me reports.
export async function loadRole(): Promise<SessionResult> {
  const { data, error, response } = await getApiClient().GET('/staff/me');
  if (!data) {
    if (!keepsSession(response)) signOutLocally();
    return failure(response?.status ?? 0, error);
  }
  setState({
    status: 'signedIn',
    role: data.role,
    accessState: data.accessState ?? undefined,
  });
  return { ok: true };
}

export async function login(email: string, password: string): Promise<LoginResult> {
  const { data, error, response } = await getApiClient().POST('/staff/login', {
    body: { email, password },
  });
  if (!data) return failure(response?.status ?? 0, error);
  if (data.ticket) {
    const step = data.next === 'setup' ? 'setup' : 'code';
    return { ok: true, next: { step, ticket: data.ticket } };
  }
  setAccessToken(data.accessToken ?? undefined);
  return loadRole();
}

export async function logout(): Promise<void> {
  try {
    await getApiClient().POST('/staff/logout');
  } finally {
    signOutLocally();
  }
}

// Two tabs share one cookie. If the other tab refreshed first, its new cookie works a moment later.
async function refreshOnceMoreAfterOtherTab() {
  const first = await getApiClient().POST('/staff/refresh');
  if (!readProblemCodes(first.error)?.includes(SUPERSEDED)) return first;
  await new Promise((resolve) => setTimeout(resolve, OTHER_TAB_MS));
  return getApiClient().POST('/staff/refresh');
}

async function refreshSession(): Promise<void> {
  const { data, response } = await refreshOnceMoreAfterOtherTab();
  if (!data) {
    if (!keepsSession(response)) signOutLocally();
    return;
  }
  setAccessToken(data.accessToken);
  await loadRole();
}

// Called on app load and once after a 401. Concurrent calls share one refresh, because refresh tokens rotate.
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

export function resetSessionForTests(): void {
  pendingRestore = undefined;
  setAccessToken(undefined);
  setState({ status: 'unknown' });
}
