import 'fake-indexeddb/auto';

import type { ApiClient } from '@dreamylearn/api-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getPendingRenewals,
  getStoredAccess,
  renewOnDevice,
  setLinkedChildId,
} from '../access/access-store';
import { countPlay, loadPlayDays } from '../daily-play/daily-play-storage';
import { getActivePath } from '../my-path';
import { setAccessToken } from '../parent/session-token';
import { getActiveChildId, setActiveChildId } from '../progress/active-child';
import { progressDatabase } from '../progress/db';
import { recordEvent } from '../progress/progress-store';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { getEarnedRewards } from '../rewards/reward-store';
import { secondsPlayedElsewhere } from '../time-limit/played-elsewhere';
import { runSync, runSyncAfterCurrent, type SyncDeps } from './run-sync';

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
      error: reply.status === 200 ? undefined : reply.body,
      init,
    };
  });
  return { client: { POST } as unknown as ApiClient, POST };
}

function emptyResponse(cursor = 'cursor-1', rejected: { id: string; reason: string }[] = []) {
  const access = {
    endsAt: null,
    serverTime: '2026-12-17T10:00:00.000Z',
    grownUpPinHash: null,
    dailyLimitMinutes: 0,
  };
  const playedElsewhere = { date: '2026-12-17', seconds: 0 };
  return { cursor, lessonProgress: [], rewards: [], rejected, access, playedElsewhere, path: null };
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
  localStorage.clear();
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

  it('restoresTheSessionAfterARestart', async () => {
    setAccessToken(undefined);
    const restore = vi.fn(async () => {
      setAccessToken('access-token');
      return undefined;
    });
    const { client } = stubClient([]);

    expect(await runSync(deps(client, restore))).toBe('synced');
    expect(restore).toHaveBeenCalledOnce();
  });

  it('storesTheAccessAndSendsRenewalsOnce', async () => {
    const now = new Date('2026-12-17T09:00:00.000Z');
    await renewOnDevice(CHILD, new Date('2026-12-20T09:00:00.000Z'), now);
    const access = {
      endsAt: '2027-01-17T09:00:00.000Z',
      serverTime: now.toISOString(),
      grownUpPinHash: 'hash',
      dailyLimitMinutes: 0,
    };
    const { client, POST } = stubClient([
      { status: 200, body: { ...emptyResponse(), access } },
      { status: 200, body: { ...emptyResponse(), access } },
    ]);

    await runSync(deps(client));
    await runSync(deps(client));

    expect(POST.mock.calls[0]?.[1].body).toHaveProperty('renewals', [
      expect.objectContaining({ endsAt: '2026-12-20T09:00:00.000Z' }),
    ]);
    expect(POST.mock.calls[1]?.[1].body).not.toHaveProperty('renewals');
    expect(await getStoredAccess(CHILD)).toEqual({ endsAt: access.endsAt, pinHash: 'hash' });
  });

  it('keepsRenewalsWhenTheServerIsUnreachable', async () => {
    await renewOnDevice(CHILD, new Date('2026-12-20T09:00:00.000Z'));
    const { client } = stubClient([new TypeError('network down')]);

    expect(await runSync(deps(client))).toBe('retryLater');

    expect(await getPendingRenewals(CHILD)).toHaveLength(1);
  });

  describe('on a linked device', () => {
    beforeEach(async () => {
      setAccessToken(undefined);
      await setLinkedChildId(CHILD);
      await queueEvent();
    });

    it('syncsWithoutAnyoneSignedIn', async () => {
      const restore = vi.fn(async () => undefined);
      const { client, POST } = stubClient([]);

      expect(await runSync(deps(client, restore))).toBe('synced');

      expect(POST.mock.calls[0]?.[0]).toBe('/device/sync');
      expect(restore).not.toHaveBeenCalled();
      expect(await pendingCount()).toBe(0);
    });

    it('removesTheChildWhenAnAdultDisconnectedIt', async () => {
      const { client } = stubClient([{ status: 401, body: { errors: ['device_unlinked'] } }]);

      expect(await runSync(deps(client))).toBe('childMissing');

      expect(await progressDatabase.progressEvents.count()).toBe(0);
      expect(await progressDatabase.settings.get('linkedChildId')).toBeUndefined();
      expect(await getActiveChildId()).toBe(LOCAL_CHILD_ID);
    });

    it('keepsTheChildWhenOnlyTheCookieIsGone', async () => {
      const { client } = stubClient([{ status: 401, body: { errors: ['device_unknown'] } }]);

      expect(await runSync(deps(client))).toBe('signedOut');

      expect(await pendingCount()).toBe(1);
      expect(await getActiveChildId()).toBe(CHILD);
    });
  });

  it('isSingleFlight', async () => {
    const { client, POST } = stubClient([{ status: 200, body: emptyResponse() }]);

    const [first, second] = await Promise.all([runSync(deps(client)), runSync(deps(client))]);

    expect(first).toBe(second);
    expect(POST).toHaveBeenCalledTimes(1);
  });

  it('sendsARenewalMadeDuringARunningSync', async () => {
    const { client, POST } = stubClient([]);
    let answerFirst = () => {};
    const firstAnswer = new Promise<void>((resolve) => (answerFirst = resolve));
    const answer = POST.getMockImplementation()!;
    POST.mockImplementationOnce(async (path, init) => {
      await firstAnswer;
      return answer(path, init);
    });

    const running = runSync(deps(client));
    await vi.waitFor(() => expect(POST).toHaveBeenCalledTimes(1));
    await renewOnDevice(CHILD, new Date('2026-12-20T10:00:00.000Z'));
    const afterwards = runSyncAfterCurrent(deps(client));
    answerFirst();
    await Promise.all([running, afterwards]);

    expect(POST).toHaveBeenCalledTimes(2);
    expect(POST.mock.calls[1]?.[1].body).toMatchObject({
      renewals: [{ endsAt: '2026-12-20T10:00:00.000Z' }],
    });
    expect(await getPendingRenewals(CHILD)).toEqual([]);
  });

  it('storesRewardsFromTheResponse', async () => {
    const rewards = [{ rewardSlug: 'first-lesson', earnedAt: '2026-12-17T09:30:00.000Z' }];
    const { client } = stubClient([{ status: 200, body: { ...emptyResponse(), rewards } }]);

    await runSync(deps(client));

    expect(await getEarnedRewards(CHILD)).toContain('first-lesson');
  });

  it('keeps the path from the adult, and drops it when it was taken away', async () => {
    const path = { id: 'path-1', title: 'Weekend', lessonIds: ['lang-letters-01'] };
    const { client } = stubClient([
      { status: 200, body: { ...emptyResponse(), path } },
      { status: 200, body: emptyResponse() },
    ]);

    await runSync(deps(client));
    expect(await getActivePath()).toEqual({ title: 'Weekend', lessonIds: ['lang-letters-01'] });
    await runSync(deps(client));
    expect(await getActivePath()).toBeUndefined();
  });

  describe('play time', () => {
    const dayBefore = new Date('2026-12-16T10:00:00.000Z');
    const thisDay = new Date('2026-12-17T10:00:00.000Z');
    const sentPlayTime = (POST: ReturnType<typeof stubClient>['POST'], call = 0) =>
      (POST.mock.calls[call]?.[1].body as { playTime?: unknown }).playTime;

    beforeEach(() => {
      countPlay(CHILD, { seconds: 600, artSeconds: 120, drawings: 2 }, dayBefore);
      countPlay(CHILD, { seconds: 90 }, thisDay);
    });

    it('sends days played offline, then keeps only today', async () => {
      const { sourceId } = loadPlayDays(CHILD);
      const { client, POST } = stubClient([]);

      await runSync(deps(client));
      await runSync(deps(client));

      const today = { date: '2026-12-17', seconds: 90, artSeconds: 0, drawings: 0 };
      expect(sentPlayTime(POST)).toEqual({
        sourceId,
        today: '2026-12-17',
        days: [{ date: '2026-12-16', seconds: 600, artSeconds: 120, drawings: 2 }, today],
      });
      expect(sentPlayTime(POST, 1)).toEqual({ sourceId, today: '2026-12-17', days: [today] });
    });

    it('sends them from a linked device too', async () => {
      setAccessToken(undefined);
      await setLinkedChildId(CHILD);
      const { client, POST } = stubClient([]);

      await runSync(deps(client));

      expect(POST.mock.calls[0]?.[0]).toBe('/device/sync');
      expect(loadPlayDays(CHILD).days).toMatchObject([{ date: '2026-12-17', seconds: 90 }]);
    });

    it('keeps every day when the sync fails', async () => {
      const { client } = stubClient([{ status: 500 }]);

      expect(await runSync(deps(client))).toBe('retryLater');

      expect(loadPlayDays(CHILD).days).toHaveLength(2);
    });

    it('stores what was played on other devices', async () => {
      const playedElsewhere = { date: '2026-12-17', seconds: 900 };
      const { client } = stubClient([
        { status: 200, body: { ...emptyResponse(), playedElsewhere } },
      ]);

      await runSync(deps(client));

      expect(secondsPlayedElsewhere(CHILD, thisDay)).toBe(900);
    });
  });
});
