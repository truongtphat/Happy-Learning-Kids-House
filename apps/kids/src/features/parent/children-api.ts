import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../shared/api/api-client';
import { describeApiError, type ErrorNamespace } from '../../shared/api/error-codes';
import { readProblemCodes } from '../../shared/api/problem';
import { withSession } from './session';

export type ChildProfile = components['schemas']['ChildResponse'];
export type ChildInput = components['schemas']['CreateChildRequest'];

export type CallResult<T> = { ok: true; data: T } | { ok: false; status: number; errorKey: string };

type ApiReply<T> = { data?: T; error?: unknown; response: Response };

const NETWORK_STATUS = 0;

async function run<T>(
  call: () => Promise<ApiReply<T>>,
  namespace: ErrorNamespace = 'children',
): Promise<CallResult<T>> {
  try {
    const { data, error, response } = await call();
    if (response.ok) return { ok: true, data: data as T };
    return {
      ok: false,
      status: response.status,
      errorKey: describeApiError(response.status, readProblemCodes(error), namespace),
    };
  } catch {
    return {
      ok: false,
      status: NETWORK_STATUS,
      errorKey: describeApiError(NETWORK_STATUS, undefined, namespace),
    };
  }
}

export function listChildren() {
  const client = getApiClient();
  return run(() => withSession(() => client.GET('/children')));
}

export function createChild(input: ChildInput) {
  const client = getApiClient();
  return run(() => withSession(() => client.POST('/children', { body: input })));
}

export function updateChild(childId: string, input: ChildInput) {
  const client = getApiClient();
  return run(() =>
    withSession(() =>
      client.PUT('/children/{id}', { params: { path: { id: childId } }, body: input }),
    ),
  );
}

export function deleteChild(childId: string) {
  const client = getApiClient();
  return run(() =>
    withSession(() => client.DELETE('/children/{id}', { params: { path: { id: childId } } })),
  );
}

export function setChildPin(childId: string, pictures: string[]) {
  const client = getApiClient();
  return run(() =>
    withSession(() =>
      client.PUT('/children/{id}/pin', { params: { path: { id: childId } }, body: { pictures } }),
    ),
  );
}

export function clearChildPin(childId: string) {
  const client = getApiClient();
  return run(() =>
    withSession(() => client.DELETE('/children/{id}/pin', { params: { path: { id: childId } } })),
  );
}

export function verifyChildPin(childId: string, pictures: string[]) {
  const client = getApiClient();
  return run(() =>
    withSession(() =>
      client.POST('/children/{id}/pin/verify', {
        params: { path: { id: childId } },
        body: { pictures },
      }),
    ),
  );
}
