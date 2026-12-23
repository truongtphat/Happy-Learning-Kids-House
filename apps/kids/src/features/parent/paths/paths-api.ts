import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../../shared/api/api-client';
import { getActiveChildId } from '../../progress/active-child';
import { callApi } from '../call-api';
import { withSession } from '../session';

export type LearningPath = components['schemas']['PathResponse'];
export type PathInput = { title: string; lessonIds: string[] };

export function listPaths() {
  const client = getApiClient();
  return callApi(() => withSession(() => client.GET('/paths')));
}

export async function savePathInput(pathId: string | undefined, input: PathInput) {
  const client = getApiClient();
  const result = await callApi(
    () =>
      withSession(() =>
        pathId
          ? client.PUT('/paths/{id}', { params: { path: { id: pathId } }, body: input })
          : client.POST('/paths', { body: input }),
      ),
    'paths',
  );
  if (result.ok) await syncIfPlayingHere(result.data.childIds);
  return result;
}

export async function deletePath({ id, childIds }: LearningPath) {
  const client = getApiClient();
  const result = await callApi(
    () => withSession(() => client.DELETE('/paths/{id}', { params: { path: { id } } })),
    'paths',
  );
  if (result.ok) await syncIfPlayingHere(childIds);
  return result;
}

/** Gives the child this path instead of any other; null takes theirs away. */
export async function givePath(childId: string, pathId: string | null) {
  const client = getApiClient();
  const result = await callApi(
    () =>
      withSession(() =>
        client.PUT('/children/{id}/path', { params: { path: { id: childId } }, body: { pathId } }),
      ),
    'paths',
  );
  if (result.ok) await syncIfPlayingHere([childId]);
  return result;
}

// The child on this device sees the change at once; other devices get it with their next sync.
async function syncIfPlayingHere(childIds: string[]): Promise<void> {
  try {
    if (!childIds.includes(await getActiveChildId())) return;
    void import('../../sync/run-sync').then((sync) => sync.runSyncAfterCurrent());
  } catch {
    // The path is saved; the next sync brings it.
  }
}
