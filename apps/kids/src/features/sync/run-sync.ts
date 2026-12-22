import type { ApiClient, components } from '@dreamylearn/api-client';

import { getApiClient } from '../../shared/api/api-client';
import { loadDailyPlay } from '../daily-play';
import { restore } from '../parent/session';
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

const BATCH_SIZE = 100;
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
  if (!canSync(childId)) return 'skipped';

  const cursorKey = `syncCursor:${childId}`;
  let since = (await getSetting(cursorKey)) ?? null;
  let sentEvents = false;

  for (;;) {
    const batch = await nextBatch(childId);
    const isPull = batch.length === 0;
    if (isPull && sentEvents) return 'synced';

    const playDay = todaysPlayDay(childId, deps.now());
    const result = await sendBatch(deps, buildSyncRequest(childId, since, batch, playDay));
    if (result.kind === 'childMissing') await leaveMissingChild(childId);
    if (result.kind !== 'ok') return result.kind;

    await applySyncResponse(deps, childId, batch, result.data);
    since = result.data.cursor;
    if (isPull) return 'synced';
    sentEvents = true;
  }
}

// The server also answers "not found" for another parent's child. Only a child this parent synced
// before was really deleted; anyone else's unsent progress must stay.
async function leaveMissingChild(childId: string): Promise<void> {
  const accountId = getAccountId();
  const owner = await getSetting(`syncOwner:${childId}`);
  if (accountId !== undefined && owner === accountId) await clearChildLocalData(childId);
  else await setActiveChildId(LOCAL_CHILD_ID);
}

function todaysPlayDay(childId: string, now: Date): SyncRequest['playDay'] {
  const { date, seconds } = loadDailyPlay(childId, now);
  return seconds === 0 ? undefined : { date, seconds };
}

function canSync(childId: string): boolean {
  return getAccessToken() !== undefined && childId !== LOCAL_CHILD_ID && isOnline();
}

function isOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

async function nextBatch(childId: string): Promise<ProgressEvent[]> {
  return getPendingEvents(BATCH_SIZE, childId);
}

async function sendBatch(deps: SyncDeps, request: SyncRequest): Promise<SendResult> {
  let reply = await post(deps, request);
  if (reply.status === HTTP_UNAUTHORIZED) {
    await deps.restore();
    reply = await post(deps, request);
  }
  if (reply.status === HTTP_UNAUTHORIZED) return { kind: 'signedOut' };
  if (reply.status === HTTP_NOT_FOUND) return { kind: 'childMissing' };
  if (reply.data && reply.status >= 200 && reply.status < 300) {
    return { kind: 'ok', data: reply.data };
  }
  return { kind: 'retryLater' };
}

type PostReply = { status: number; data?: SyncResponse };

async function post(deps: SyncDeps, body: SyncRequest): Promise<PostReply> {
  try {
    const { data, response } = await deps.client.POST('/sync', { body });
    return { status: response.status, data };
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
