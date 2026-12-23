import { beforeEach, expect, it, vi } from 'vitest';

import { getApiClient } from '../../../shared/api/api-client';
import { runSyncAfterCurrent } from '../../sync/run-sync';
import { givePath } from './paths-api';

const PUT = vi.fn();
vi.mock('../../../shared/api/api-client', () => ({ getApiClient: vi.fn() }));
vi.mock('../session', () => ({ withSession: (call: () => unknown) => call() }));
vi.mock('../../progress/active-child', () => ({ getActiveChildId: vi.fn(async () => 'child-1') }));
vi.mock('../../sync/run-sync', () => ({ runSyncAfterCurrent: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getApiClient).mockReturnValue({ PUT } as never);
  PUT.mockResolvedValue({ response: new Response(null, { status: 204 }) });
});

it('syncs at once when the child plays on this device', async () => {
  expect(await givePath('child-1', 'path-1')).toMatchObject({ ok: true });
  await vi.waitFor(() => expect(runSyncAfterCurrent).toHaveBeenCalledOnce());
});

it('leaves the sync alone for another child, or when nothing was saved', async () => {
  await givePath('child-2', 'path-1');
  PUT.mockResolvedValue({ error: {}, response: new Response(null, { status: 500 }) });
  await givePath('child-1', 'path-1');
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(runSyncAfterCurrent).not.toHaveBeenCalled();
});
