import { describeApiError } from '../../shared/api/error-codes';
import { readProblemCodes } from '../../shared/api/problem';
import { withSession } from './session';

export type StaffResult<T> = { ok: true; data: T } | { ok: false; errorKey: string };

type ApiCall<T> = { data?: T; error?: unknown; response: Response };

/** `errorKeys`: texts for codes that mean something special to one feature. */
export async function staffCall<T>(
  call: () => Promise<ApiCall<T>>,
  errorKeys: Readonly<Record<string, string>> = {},
): Promise<StaffResult<T>> {
  const { data, error, response } = await withSession(call);
  if (response.ok) return { ok: true, data: data as T };
  const codes = readProblemCodes(error) ?? [];
  const ownKey = codes.map((code) => errorKeys[code]).find(Boolean);
  return { ok: false, errorKey: ownKey ?? describeApiError(response.status, codes) };
}
