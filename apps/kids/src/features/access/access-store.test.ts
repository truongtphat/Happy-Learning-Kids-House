import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as activeChild from '../progress/active-child';
import { progressDatabase } from '../progress/db';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { getTimeLimitMinutes } from '../time-limit/time-limit';
import {
  applyServerAccess,
  getAccessState,
  getPendingRenewals,
  getStoredAccess,
  renewOnDevice,
  savePassEnd,
} from './access-store';

const CHILD = 'child-1';
const at = (day: number) => new Date(Date.UTC(2026, 11, day));

beforeEach(async () => {
  vi.restoreAllMocks();
  await progressDatabase.settings.clear();
  await activeChild.setActiveChildId(CHILD);
});

describe('getAccessState', () => {
  it('needsAnAccountAndAPass', async () => {
    expect(await getAccessState(at(10))).toBe('closed');
    await savePassEnd(CHILD, at(20).toISOString());
    expect(await getAccessState(at(10))).toBe('open');
    await activeChild.setActiveChildId(LOCAL_CHILD_ID);
    expect(await getAccessState(at(10))).toBe('demo');
  });

  it('closesOfflineWhenTheEndIsReached', async () => {
    await savePassEnd(CHILD, at(20).toISOString());
    expect(await getAccessState(at(20))).toBe('closed');
  });

  it('turningTheClockBackDoesNotReopen', async () => {
    await savePassEnd(CHILD, at(20).toISOString());
    expect(await getAccessState(at(21))).toBe('closed');
    expect(await getAccessState(at(5))).toBe('closed');
  });

  it('offersOnlyTheDemoWhenStorageFails', async () => {
    vi.spyOn(activeChild, 'getActiveChildId').mockRejectedValue(new Error('no storage'));
    expect(await getAccessState(at(10))).toBe('demo');
  });
});

describe('renewing', () => {
  it('opensAtOnceAndWaitsForTheServer', async () => {
    await savePassEnd(CHILD, at(9).toISOString());
    await renewOnDevice(CHILD, at(16), at(10));

    expect(await getAccessState(at(10))).toBe('open');
    expect(await getPendingRenewals(CHILD)).toEqual([
      expect.objectContaining({ createdAt: at(10).toISOString(), endsAt: at(16).toISOString() }),
    ]);
  });

  it('worksAfterTheClockWasWronglyAhead', async () => {
    expect(await getAccessState(at(30))).toBe('closed');
    await renewOnDevice(CHILD, at(16), at(10));
    expect(await getAccessState(at(10))).toBe('open');
  });

  it('neverShortensALongerPass', async () => {
    await savePassEnd(CHILD, at(28).toISOString());
    await renewOnDevice(CHILD, at(16), at(10));
    expect((await getStoredAccess(CHILD))?.endsAt).toBe(at(28).toISOString());
  });
});

describe('applyServerAccess', () => {
  const answer = (endsAt: string | null) => ({
    endsAt,
    serverTime: at(10).toISOString(),
    grownUpPinHash: 'hash',
    dailyLimitMinutes: 30,
  });

  it('learnsTheDailyLimit', async () => {
    await applyServerAccess(CHILD, answer(at(20).toISOString()), []);
    expect(getTimeLimitMinutes(CHILD)).toBe(30);
  });

  it('theServerCanEndAccessEarly', async () => {
    await savePassEnd(CHILD, at(20).toISOString());
    await applyServerAccess(CHILD, answer(null), []);
    expect(await getAccessState(at(10))).toBe('closed');
    expect((await getStoredAccess(CHILD))?.pinHash).toBe('hash');
  });

  it('keepsARenewalMadeWhileSyncing', async () => {
    await renewOnDevice(CHILD, at(12), at(10));
    const sent = await getPendingRenewals(CHILD);
    await renewOnDevice(CHILD, at(16), at(10));

    await applyServerAccess(CHILD, answer(at(12).toISOString()), sent);

    expect(await getPendingRenewals(CHILD)).toHaveLength(1);
    expect((await getStoredAccess(CHILD))?.endsAt).toBe(at(16).toISOString());
  });
});
