import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setLinkedChildId } from '../access/access-store';
import { buildDrawing } from '../art-corner/testing';
import { getActiveChildId, setActiveChildId } from '../progress/active-child';
import { progressDatabase } from '../progress/db';
import { recordEvent } from '../progress/progress-store';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { runSync } from '../sync/run-sync';
import { logout } from './session';
import { signOut } from './sign-out';

vi.mock('../sync/run-sync', () => ({ runSync: vi.fn() }));
vi.mock('./session', () => ({ logout: vi.fn() }));

function recordStart() {
  return recordEvent({ lessonId: 'l1', lessonVersion: 1, type: 'started', payload: {} });
}

async function keepDrawings(childId: string, count: number) {
  for (let index = 0; index < count; index += 1) {
    await progressDatabase.drawings.put(buildDrawing({ id: `${childId}-${index}`, childId }));
  }
}

beforeEach(async () => {
  await progressDatabase.progressEvents.clear();
  await progressDatabase.settings.clear();
  await progressDatabase.drawings.clear();
  await setActiveChildId('child-1');
  vi.mocked(runSync).mockReset().mockResolvedValue('retryLater');
  vi.mocked(logout).mockReset().mockResolvedValue(undefined);
});

describe('signOut', () => {
  it('savesFirstThenRemovesTheChildrenFromTheDevice', async () => {
    await recordStart();
    vi.mocked(runSync).mockImplementation(async () => {
      await progressDatabase.progressEvents.toCollection().modify({ syncedAt: 'now' });
      return 'synced';
    });

    expect(await signOut()).toBe('signedOut');

    expect(await progressDatabase.progressEvents.count()).toBe(0);
    expect(await getActiveChildId()).toBe(LOCAL_CHILD_ID);
    expect(logout).toHaveBeenCalledOnce();
  });

  it('keepsEverythingWhenProgressCouldNotBeSaved', async () => {
    await recordStart();

    expect(await signOut()).toEqual({ unsavedProgress: true, drawings: 0 });

    expect(await progressDatabase.progressEvents.count()).toBe(1);
    expect(logout).not.toHaveBeenCalled();
  });

  it('discardsUnsavedProgressOnlyWhenAsked', async () => {
    await recordStart();

    expect(await signOut({ discardUnsaved: true })).toBe('signedOut');

    expect(await progressDatabase.progressEvents.count()).toBe(0);
    expect(logout).toHaveBeenCalledOnce();
  });

  it('keepsTheProfileWithoutAnAccount', async () => {
    await setActiveChildId(LOCAL_CHILD_ID);
    await recordStart();

    expect(await signOut()).toBe('signedOut');

    expect(await progressDatabase.progressEvents.count()).toBe(1);
  });

  it('leavesTheLinkedChildPlayingWithTheirUnsavedProgress', async () => {
    await setLinkedChildId('child-1');
    await recordStart();

    expect(await signOut()).toBe('signedOut');

    expect(await progressDatabase.progressEvents.count()).toBe(1);
    expect(await getActiveChildId()).toBe('child-1');
  });

  it('finishesWhenTheServerCannotBeReached', async () => {
    vi.mocked(logout).mockRejectedValue(new TypeError('offline'));
    await expect(signOut()).resolves.toBe('signedOut');
  });

  it('stopsBeforeDrawingsAreLostAndGoesOnAfterYes', async () => {
    await keepDrawings('child-1', 2);
    await keepDrawings('child-2', 1);

    expect(await signOut()).toEqual({ unsavedProgress: false, drawings: 3 });
    expect(await progressDatabase.drawings.count()).toBe(3);
    expect(logout).not.toHaveBeenCalled();

    expect(await signOut({ discardUnsaved: true })).toBe('signedOut');
    expect(await progressDatabase.drawings.count()).toBe(0);
  });

  it('doesNotCountTheDrawingsOfTheLinkedChildBecauseTheyStay', async () => {
    await setLinkedChildId('child-1');
    await keepDrawings('child-1', 2);

    expect(await signOut()).toBe('signedOut');

    expect(await progressDatabase.drawings.count()).toBe(2);
  });
});
