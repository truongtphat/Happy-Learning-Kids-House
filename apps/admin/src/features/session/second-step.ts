import { getApiClient } from '../../shared/api/api-client';
import { failure, loadRole, type SessionResult } from './session';
import { setAccessToken } from './session-token';
import { staffCall, type StaffResult } from './staff-call';

export type SecondStepSetup = { secret: string; address: string };
export type SecondStepStatus = {
  isAvailable: boolean;
  isRequired: boolean;
  isSetUp: boolean;
  recoveryCodesLeft: number;
};

export async function enterSecondStep(
  ticket: string,
  code: string,
  rememberComputer: boolean,
): Promise<SessionResult> {
  const { data, error, response } = await getApiClient().POST('/staff/second-step', {
    body: { ticket, code, rememberComputer },
  });
  if (!data) return failure(response.status, error);
  setAccessToken(data.accessToken);
  return loadRole();
}

/** With the ticket from sign-in, or without one for the person who is signed in. */
export function startSetup(ticket?: string): Promise<StaffResult<SecondStepSetup>> {
  return withOrWithoutSession(ticket, () =>
    getApiClient().POST('/staff/second-step/setup', { body: { ticket: ticket ?? null } }),
  );
}

/** Answers with the recovery codes. The server has ended every other session. */
export async function confirmSetup(
  code: string,
  ticket?: string,
): Promise<StaffResult<readonly string[]>> {
  const result = await withOrWithoutSession(ticket, () =>
    getApiClient().POST('/staff/second-step/setup/confirm', {
      body: { ticket: ticket ?? null, code },
    }),
  );
  if (!result.ok) return result;
  setAccessToken(result.data.accessToken);
  return { ok: true, data: result.data.recoveryCodes };
}

export async function loadSecondStep(): Promise<StaffResult<SecondStepStatus>> {
  const result = await staffCall(() => getApiClient().GET('/staff/second-step'));
  if (!result.ok) return result;
  return {
    ok: true,
    data: { ...result.data, recoveryCodesLeft: Number(result.data.recoveryCodesLeft) },
  };
}

export async function confirmPassword(password: string): Promise<SessionResult> {
  const result = await staffCall(() =>
    getApiClient().POST('/staff/confirm-password', { body: { password } }),
  );
  if (!result.ok) return result;
  setAccessToken(result.data.accessToken);
  return { ok: true };
}

type ApiCall<T> = () => Promise<{ data?: T; error?: unknown; response: Response }>;

// Before the sign-in is finished there is no session that a 401 could renew.
async function withOrWithoutSession<T>(
  ticket: string | undefined,
  call: ApiCall<T>,
): Promise<StaffResult<T>> {
  if (ticket === undefined) return staffCall(call);
  const { data, error, response } = await call();
  return data === undefined ? failure(response.status, error) : { ok: true, data };
}
