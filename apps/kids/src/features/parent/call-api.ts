import { describeApiError, type ErrorNamespace } from '../../shared/api/error-codes';
import { readProblemCodes } from '../../shared/api/problem';

export type CallResult<T> = { ok: true; data: T } | { ok: false; status: number; errorKey: string };

type ApiReply<T> = { data?: T; error?: unknown; response: Response };

const NETWORK_STATUS = 0;

export async function callApi<T>(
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
