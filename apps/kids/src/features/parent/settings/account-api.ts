import { getApiClient } from '../../../shared/api/api-client';
import { callApi } from '../call-api';
import { restore, withSession } from '../session';
import { getAccessToken } from '../session-token';

export function exportAccount() {
  const client = getApiClient();
  return callApi(() => withSession(() => client.GET('/account/export')));
}

export async function deleteAccount(password: string) {
  if (getAccessToken() === undefined) await restore();
  const client = getApiClient();
  return callApi(() => client.DELETE('/account', { body: { password } }));
}
