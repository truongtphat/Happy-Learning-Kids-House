import 'fake-indexeddb/auto';

import type { ApiClient } from '@dreamylearn/api-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { saveDailyPlay } from '../daily-play/daily-play-storage';
import { setAccessToken } from '../parent/session-token';
import { getActiveChildId, setActiveChildId } from '../progress/active-child';
import { progressDatabase } from '../progress/db';
import { recordEvent } from '../progress/progress-store';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { getEarnedRewards } from '../rewards/reward-store';
import { runSync, type SyncDeps } from './run-sync';

const CHILD = '22222222-2222-4222-8222-222222222222';

type Reply = { status: number; body?: unknown } | Error;

function stubClient(replies: Reply[]) {
  const POST = vi.fn(async (_path: string, init: { body: { events: { id: string }[] | null } }) => {
    const reply = replies.shift() ?? { status: 200, body: emptyResponse() };
    if (reply instanceof Error) throw reply;
    const response = new Response(null, { status: reply.status });
    return {
      data: reply.status === 200 ? reply.body : undefined,
      response,
      error: undefined,
      init,
    };
  });
  return { client: { POST } as unknown as ApiClient, POST };
}

function emptyResponse(cursor = 'cursor-1', rejected: { id: string; reason: string }[] = []) {
  return { cursor, lessonProgress: [], rewards: [], rejected };
}

const tokenFor = (accountId: string) => `h.${btoa(JSON.stringify({ sub: accountId }))}.s`;

function deps(client: ApiClient, restore = vi.fn(async () => undefined)): SyncDeps {
  return { client, now: () => new Date('2026-12-17T10:00:00.000Z'), restore };
}

async function queueEvent(lessonId = 'lesson-a') {
  return recordEvent({ lessonId, lessonVersion: 1, type: 'completed', payload: { stars: 2 } });
}

async function pendingCount() {
  return progressDatabase.progressEvents.filter((event) => !event.syncedAt).count();
}

beforeEach(async () => {
  await progressDatabase.progressEvents.clear();
  await progressDatabase.lessonProgress.clear();
  await progressDatabase.settings.clear();
  setAccessToken('access-token');
  await setActiveChildId(CHILD);
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
});

describe('runSync', () => {
  it('skipsWhenSignedOutOrLocalChild', async () => {
    const { client, POST } = stubClient([]);
    await queueEvent();

    setAccessToken(undefined);
    expect(await runSync(deps(client))).toBe('skipped');

    setAccessToken('access-token');
    await setActiveChildId(LOCAL_CHILD_ID);
    expect(await runSync(deps(client))).toBe('skipped');

    expect(POST).not.toHaveBeenCalled();
    expect(await pendingCount()).toBe(1);
  });

  it('marksSentAndRejectedEventsSynced', async () => {
    await queueEvent('a');
    await queueEvent('b');
    await queueEvent('c');
    const sent = await progressDatabase.progressEvents.toArray();
    const rejectedId = sent[2]?.id ?? '';
    const { client } = stubClient([
      {
        status: 200,
        body: emptyResponse('cursor-9', [{ id: rejectedId, reason: 'invalid_stars' }]),
      },
      { status: 200, body: emptyResponse('cursor-9') },
    ]);

    expect(await runSync(deps(client))).toBe('synced');

    const rows = await progressDatabase.progressEvents.toArray();
    expect(rows.every((row) => row.syncedAt !== undefined)).toBe(true);
    expect(await progressDatabase.settings.get(`syncCursor:${CHILD}`)).toEqual({
      key: `syncCursor:${CHILD}`,
      value: 'cursor-9',
    });
  });

  it('sendsAnEmptyBatchOncePerRunToPullChanges', async () => {
    const { client, POST } = stubClient([{ status: 200, body: emptyResponse() }]);

    expect(await runSync(deps(client))).toBe('synced');

    expect(POST).toHaveBeenCalledTimes(1);
    expect(POST.mock.calls[0]?.[1].body.events).toEqual([]);
  });

  it('keepsEventsQueuedOnServerOrNetworkError', async () => {
    await queueEvent();
    const serverError = stubClient([{ status: 500 }]);
    expect(await runSync(deps(serverError.client))).toBe('retryLater');
    expect(await pendingCount()).toBe(1);

    const networkError = stubClient([new TypeError('network down')]);
    await expect(runSync(deps(networkError.client))).resolves.toBe('retryLater');
    expect(await pendingCount()).toBe(1);
  });

  it('retriesOnceAfterA401', async () => {
    await queueEvent();
    const restore = vi.fn(async () => undefined);
    const { client, POST } = stubClient([{ status: 401 }, { status: 200, body: emptyResponse() }]);

    expect(await runSync(deps(client, restore))).toBe('synced');

    expect(restore).toHaveBeenCalledTimes(1);
    expect(POST).toHaveBeenCalledTimes(2);
    expect(await pendingCount()).toBe(0);
  });

  it('sendingTwiceIsHarmless', async () => {
    const lessonProgress = [
      { lessonId: 'lesson-a', bestStars: 2, completedAt: '2026-12-17T09:00:00.000Z', attempts: 1 },
    ];
    const reply = { status: 200, body: { ...emptyResponse(), lessonProgress } };
    const { client } = stubClient([reply, reply]);

    await runSync(deps(client));
    const first = await progressDatabase.lessonProgress.toArray();
    await runSync(deps(client));
    const second = await progressDatabase.lessonProgress.toArray();

    expect(second).toEqual(first);
  });

  it('removesTheDeviceCopyOfAChildThisParentDeletedElsewhere', async () => {
    setAccessToken(tokenFor('parent-1'));
    const { client } = stubClient([{ status: 200, body: emptyResponse() }, { status: 404 }]);
    await runSync(deps(client));
    await queueEvent();

    expect(await runSync(deps(client))).toBe('childMissing');

    expect(await progressDatabase.progressEvents.count()).toBe(0);
    expect(await getActiveChildId()).toBe(LOCAL_CHILD_ID);
  });

  it('keepsUnsentProgressOfAnotherParentsChild', async () => {
    setAccessToken(tokenFor('parent-1'));
    const { client } = stubClient([{ status: 200, body: emptyResponse() }, { status: 404 }]);
    await runSync(deps(client));
    await queueEvent();
    setAccessToken(tokenFor('parent-2'));

    expect(await runSync(deps(client))).toBe('childMissing');

    expect(await pendingCount()).toBe(1);
    expect(await getActiveChildId()).toBe(LOCAL_CHILD_ID);
  });

  it('isSingleFlight', async () => {
    const { client, POST } = stubClient([{ status: 200, body: emptyResponse() }]);

    const [first, second] = await Promise.all([runSync(deps(client)), runSync(deps(client))]);

    expect(first).toBe(second);
    expect(POST).toHaveBeenCalledTimes(1);
  });

  it('storesRewardsFromTheResponse', async () => {
    const rewards = [{ rewardSlug: 'first-lesson', earnedAt: '2026-12-17T09:30:00.000Z' }];
    const { client } = stubClient([{ status: 200, body: { ...emptyResponse(), rewards } }]);

    await runSync(deps(client));

    expect(await getEarnedRewards(CHILD)).toContain('first-lesson');
  });

  it('sendsTodaysPlayDay', async () => {
    saveDailyPlay(CHILD, { date: '2026-12-17', seconds: 90 });
    const { client, POST } = stubClient([{ status: 200, body: emptyResponse() }]);

    await runSync(deps(client));

    expect(POST.mock.calls[0]?.[1].body).toHaveProperty('playDay', {
      date: '2026-12-17',
      seconds: 90,
    });
  });
});
