import { describeApiError } from '../../shared/api/error-codes';
import { readProblemCodes } from '../../shared/api/problem';
import { withSession } from './session';

/** One thing that is wrong with sent content. `path` is its place, `text` the server's own words. */
export type ContentProblem = { code: string; path: string; text: string };

export type StaffResult<T> =
  { ok: true; data: T } | { ok: false; errorKey: string; problems?: ContentProblem[] };

function readContentProblems(error: unknown): ContentProblem[] | undefined {
  const problems = (error as { problems?: ContentProblem[] } | null | undefined)?.problems;
  return Array.isArray(problems) ? problems : undefined;
}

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
  const errorKey = ownKey ?? describeApiError(response.status, codes);
  const problems = readContentProblems(error);
  return problems ? { ok: false, errorKey, problems } : { ok: false, errorKey };
}
