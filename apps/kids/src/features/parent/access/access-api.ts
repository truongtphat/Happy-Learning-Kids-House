import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../../shared/api/api-client';
import { savePassEnd } from '../../access/access-store';
import { callApi, type CallResult } from '../call-api';
import { withPassword, withSession } from '../session';

export type AccessPass = components['schemas']['AccessPassResponse'];
export type LinkedDevice = components['schemas']['LinkedDeviceResponse'];

const path = (id: string) => ({ params: { path: { id } } });

export async function getPass(childId: string): Promise<CallResult<AccessPass>> {
  const client = getApiClient();
  const result = await callApi(() =>
    withSession(() => client.GET('/children/{id}/pass', path(childId))),
  );
  return rememberHere(childId, result);
}

export async function openPass(
  childId: string,
  endsAt: Date,
  password: string,
): Promise<CallResult<AccessPass>> {
  const client = getApiClient();
  const body = { endsAt: endsAt.toISOString(), password };
  const result = await callApi(
    () => withPassword(() => client.PUT('/children/{id}/pass', { ...path(childId), body })),
    'access',
  );
  return rememberHere(childId, result);
}

export async function endPass(childId: string): Promise<CallResult<unknown>> {
  const client = getApiClient();
  const result = await callApi(() =>
    withSession(() => client.DELETE('/children/{id}/pass', path(childId))),
  );
  if (result.ok) await savePassEnd(childId, undefined).catch(() => undefined);
  return result;
}

// The child may play on this very device, so it learns the end date without waiting for a sync.
async function rememberHere(childId: string, result: CallResult<AccessPass>) {
  if (result.ok) {
    await savePassEnd(childId, result.data.endsAt ?? undefined).catch(() => undefined);
  }
  return result;
}

export function createLinkCode(childId: string) {
  const client = getApiClient();
  return callApi(() => withSession(() => client.POST('/children/{id}/link-codes', path(childId))));
}

export function listDevices(childId: string) {
  const client = getApiClient();
  return callApi(() => withSession(() => client.GET('/children/{id}/devices', path(childId))));
}

export function disconnectDevice(childId: string, deviceId: string) {
  const client = getApiClient();
  return callApi(() =>
    withSession(() =>
      client.DELETE('/children/{id}/devices/{deviceId}', {
        params: { path: { id: childId, deviceId } },
      }),
    ),
  );
}

export function getGrownUpPin() {
  const client = getApiClient();
  return callApi(() => withSession(() => client.GET('/account/grown-up-pin')));
}

export function setGrownUpPin(pin: string, password: string) {
  const client = getApiClient();
  return callApi(
    () => withPassword(() => client.PUT('/account/grown-up-pin', { body: { pin, password } })),
    'access',
  );
}
