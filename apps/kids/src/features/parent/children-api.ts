import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../shared/api/api-client';
import { callApi, type CallResult } from './call-api';
import { withSession } from './session';

export type { CallResult };

export type ChildProfile = components['schemas']['ChildResponse'];
export type ChildInput = components['schemas']['CreateChildRequest'];

export function listChildren() {
  const client = getApiClient();
  return callApi(() => withSession(() => client.GET('/children')));
}

export function createChild(input: ChildInput) {
  const client = getApiClient();
  return callApi(() => withSession(() => client.POST('/children', { body: input })));
}

export function updateChild(childId: string, input: ChildInput) {
  const client = getApiClient();
  return callApi(() =>
    withSession(() =>
      client.PUT('/children/{id}', { params: { path: { id: childId } }, body: input }),
    ),
  );
}

export function deleteChild(childId: string) {
  const client = getApiClient();
  return callApi(() =>
    withSession(() => client.DELETE('/children/{id}', { params: { path: { id: childId } } })),
  );
}

export function setChildPin(childId: string, pictures: string[]) {
  const client = getApiClient();
  return callApi(() =>
    withSession(() =>
      client.PUT('/children/{id}/pin', { params: { path: { id: childId } }, body: { pictures } }),
    ),
  );
}

export function clearChildPin(childId: string) {
  const client = getApiClient();
  return callApi(() =>
    withSession(() => client.DELETE('/children/{id}/pin', { params: { path: { id: childId } } })),
  );
}

export function verifyChildPin(childId: string, pictures: string[]) {
  const client = getApiClient();
  return callApi(() =>
    withSession(() =>
      client.POST('/children/{id}/pin/verify', {
        params: { path: { id: childId } },
        body: { pictures },
      }),
    ),
  );
}
