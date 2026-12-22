import { getApiClient } from '../../../shared/api/api-client';
import { callApi } from '../call-api';
import { withPassword, withSession } from '../session';

export function exportAccount() {
  const client = getApiClient();
  return callApi(() => withSession(() => client.GET('/account/export')));
}

export function deleteAccount(password: string) {
  const client = getApiClient();
  return callApi(() => withPassword(() => client.DELETE('/account', { body: { password } })));
}
