import type { ApiClient, components } from '@dreamylearn/api-client';

import { getApiClient } from '../../shared/api/api-client';
import { readProblemCodes } from '../../shared/api/problem';
import { toLocalDate } from '../../shared/date/local-date';
import { applyServerAccess, getLinkedChildId, getPendingRenewals } from '../access/access-store';
import { loadPlayDays, removeSentDays } from '../daily-play';
import { savePath } from '../my-path';
import { getSessionState, restore } from '../parent/session';
import { getAccessToken, getAccountId } from '../parent/session-token';
import { getActiveChildId, setActiveChildId } from '../progress/active-child';
import { clearChildLocalData } from '../progress/clear-account-data';
import {
  getAllLessonProgress,
  getPendingEvents,
  getSetting,
  markEventsSynced,
  putLessonProgress,
  setSetting,
} from '../progress/progress-store';
import { LOCAL_CHILD_ID, type ProgressEvent } from '../progress/progress-types';
import { saveEarnedRewards } from '../rewards';
import { savePlayedElsewhere } from '../time-limit';
import { mergeServerProgress } from './merge-server-progress';
import { buildSyncRequest, type SyncRequest } from './sync-request';

type SyncResponse = components['schemas']['SyncResponse'];

export type SyncOutcome = 'skipped' | 'synced' | 'signedOut' | 'childMissing' | 'retryLater';

export type SyncDeps = {
  client: ApiClient;
  now: () => Date;
  restore: () => Promise<void>;
};

type SendResult =
  { kind: 'ok'; data: SyncResponse } | { kind: Exclude<SyncOutcome, 'skipped' | 'synced'> };

// A child's own device is not signed in: it syncs its one child with its device link.
type SyncPath = '/sync' | '/device/sync';

const BATCH_SIZE = 100;
// The API takes at most 20 per request.
const RENEWALS_PER_REQUEST = 20;
const DEVICE_UNLINKED = 'device_unlinked';
const HTTP_UNAUTHORIZED = 401;
const HTTP_NOT_FOUND = 404;
const NO_RESPONSE_STATUS = 0;

let inFlight: Promise<SyncOutcome> | undefined;

// Single-flight: a call made while a run is in progress shares its result.
export function runSync(deps?: SyncDeps): Promise<SyncOutcome> {
  inFlight ??= performSync(deps ?? defaultDeps()).finally(() => {
    inFlight = undefined;
  });
  return inFlight;
}

// For changes that must reach the server now: a run in progress may have read the queue before them.
export async function runSyncAfterCurrent(deps?: SyncDeps): Promise<SyncOutcome> {
  await inFlight;
  return runSync(deps);
}

function defaultDeps(): SyncDeps {
  return { client: getApiClient(), now: () => new Date(), restore: safeRestore };
}

async function safeRestore(): Promise<void> {
  try {
    await restore();
  } catch {
    // A failed refresh leaves the session signed out; the retry then reports signedOut.
  }
}

async function performSync(deps: SyncDeps): Promise<SyncOutcome> {
  try {
    return await syncActiveChild(deps);
  } catch {
    return 'retryLater';
  }
}

async function syncActiveChild(deps: SyncDeps): Promise<SyncOutcome> {
  const childId = await getActiveChildId();
  if (childId === LOCAL_CHILD_ID || !isOnline()) return 'skipped';
  const path: SyncPath = (await getLinkedChildId()) === childId ? '/device/sync' : '/sync';
  if (path === '/sync' && !(await isSignedIn(deps))) return 'skipped';

  const cursorKey = `syncCursor:${childId}`;
  let since = (await getSetting(cursorKey)) ?? null;
  let sentEvents = false;

  for (;;) {
    const batch = await nextBatch(childId);
    const isPull = batch.length === 0;
    if (isPull && sentEvents) return 'synced';

    const today = toLocalDate(deps.now());
    const playDays = loadPlayDays(childId);
    const renewals = (await getPendingRenewals(childId)).slice(0, RENEWALS_PER_REQUEST);
    const request = buildSyncRequest(childId, since, batch, { ...playDays, today }, renewals);
    const result =
      path === '/sync' ? await sendBatch(deps, request) : await sendFromLinkedDevice(deps, request);
    if (result.kind === 'childMissing') await leaveMissingChild(childId, path);
    if (result.kind !== 'ok') return result.kind;

    await applySyncResponse(deps, childId, batch, result.data);
    removeSentDays(childId, playDays.days, today);
    const { date, seconds } = result.data.playedElsewhere;
    savePlayedElsewhere(childId, { date, seconds: Number(seconds) });
    await savePath(childId, result.data.path);
    await applyServerAccess(childId, result.data.access, renewals);
    since = result.data.cursor;
    if (isPull) return 'synced';
    sentEvents = true;
  }
}

// The server also answers "not found" for another parent's child. Only a child this parent synced
// before was really deleted; anyone else's unsent progress must stay.
async function leaveMissingChild(childId: string, path: SyncPath): Promise<void> {
  if (path === '/device/sync') {
    await clearChildLocalData(childId);
    return;
  }
  const accountId = getAccountId();
  const owner = await getSetting(`syncOwner:${childId}`);
  if (accountId !== undefined && owner === accountId) await clearChildLocalData(childId);
  else await setActiveChildId(LOCAL_CHILD_ID);
}

// The access token lives in memory, so after a restart the session comes back from its cookie.
async function isSignedIn(deps: SyncDeps): Promise<boolean> {
  if (getAccessToken() === undefined && getSessionState().status === 'unknown') {
    await deps.restore();
  }
  return getAccessToken() !== undefined;
}

function isOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

async function nextBatch(childId: string): Promise<ProgressEvent[]> {
  return getPendingEvents(BATCH_SIZE, childId);
}

async function sendBatch(deps: SyncDeps, request: SyncRequest): Promise<SendResult> {
  let reply = await post(deps, '/sync', request);
  if (reply.status === HTTP_UNAUTHORIZED) {
    await deps.restore();
    reply = await post(deps, '/sync', request);
  }
  if (reply.status === HTTP_UNAUTHORIZED) return { kind: 'signedOut' };
  if (reply.status === HTTP_NOT_FOUND) return { kind: 'childMissing' };
  return okOrRetry(reply);
}

// Only a clear "this link is gone" removes the child from the device; a lost cookie keeps the data.
async function sendFromLinkedDevice(deps: SyncDeps, request: SyncRequest): Promise<SendResult> {
  const reply = await post(deps, '/device/sync', request);
  if (reply.errorCodes?.includes(DEVICE_UNLINKED)) return { kind: 'childMissing' };
  if (reply.status === HTTP_UNAUTHORIZED || reply.status === HTTP_NOT_FOUND) {
    return { kind: 'signedOut' };
  }
  return okOrRetry(reply);
}

function okOrRetry(reply: PostReply): SendResult {
  if (reply.data && reply.status >= 200 && reply.status < 300) {
    return { kind: 'ok', data: reply.data };
  }
  return { kind: 'retryLater' };
}

type PostReply = { status: number; data?: SyncResponse; errorCodes?: readonly string[] };

async function post(deps: SyncDeps, path: SyncPath, body: SyncRequest): Promise<PostReply> {
  try {
    const { data, error, response } = await deps.client.POST(path, { body });
    return { status: response.status, data, errorCodes: readProblemCodes(error) };
  } catch {
    return { status: NO_RESPONSE_STATUS };
  }
}

async function applySyncResponse(
  deps: SyncDeps,
  childId: string,
  batch: ProgressEvent[],
  response: SyncResponse,
): Promise<void> {
  // Rejected events are invalid for good, so they leave the queue like accepted ones.
  await markEventsSynced(
    batch.map((event) => event.id),
    deps.now().toISOString(),
  );
  const localRows = await getAllLessonProgress();
  await putLessonProgress(mergeServerProgress(localRows, response.lessonProgress, childId));
  await setSetting(`syncCursor:${childId}`, response.cursor);
  const accountId = getAccountId();
  if (accountId !== undefined) await setSetting(`syncOwner:${childId}`, accountId);
  await saveEarnedRewards(childId, response.rewards);
}
