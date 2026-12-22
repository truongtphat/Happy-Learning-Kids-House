import 'fake-indexeddb/auto';

import { beforeEach, expect, it, vi } from 'vitest';

import { getActiveChildId } from '../progress/active-child';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { runSyncAfterCurrent } from '../sync/run-sync';
import { chooseChild } from './choose-child';

vi.mock('../sync/run-sync', () => ({ runSyncAfterCurrent: vi.fn() }));

beforeEach(() => {
  vi.mocked(runSyncAfterCurrent).mockReset().mockResolvedValue('synced');
});

it('fetchesTheChosenChildsProgressRightAway', async () => {
  let activeWhenSynced: string | undefined;
  vi.mocked(runSyncAfterCurrent).mockImplementation(async () => {
    activeWhenSynced = await getActiveChildId();
    return 'synced';
  });

  await chooseChild('child-1');

  await vi.waitFor(() => expect(activeWhenSynced).toBe('child-1'));
});

it('doesNotWaitForTheServer', async () => {
  vi.mocked(runSyncAfterCurrent).mockReturnValue(new Promise(() => {}));

  await chooseChild('child-1');

  expect(await getActiveChildId()).toBe('child-1');
});

it('doesNotSyncTheLocalProfile', async () => {
  await chooseChild(LOCAL_CHILD_ID);
  await new Promise((resolve) => setTimeout(resolve, 20));

  expect(runSyncAfterCurrent).not.toHaveBeenCalled();
});
