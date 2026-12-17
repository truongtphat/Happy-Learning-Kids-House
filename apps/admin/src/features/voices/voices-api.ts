import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../shared/api/api-client';
import { describeApiError } from '../../shared/api/error-codes';
import { readProblemCodes } from '../../shared/api/problem';
import { withSession } from '../session/session';
import type { VoiceRequest } from './voice-form-rules';

export type Voice = components['schemas']['VoiceResponse'];

export type VoiceApiResult<T> = { ok: true; data: T } | { ok: false; errorKey: string };

type ApiCall<T> = { data?: T; error?: unknown; response: Response };

async function settle<T>(call: () => Promise<ApiCall<T>>): Promise<VoiceApiResult<T>> {
  const { data, error, response } = await withSession(call);
  if (response.ok) return { ok: true, data: data as T };
  return { ok: false, errorKey: describeApiError(response.status, readProblemCodes(error)) };
}

export function listVoices(): Promise<VoiceApiResult<Voice[]>> {
  return settle(() => getApiClient().GET('/staff/voices'));
}

export function createVoice(request: VoiceRequest): Promise<VoiceApiResult<Voice>> {
  return settle(() => getApiClient().POST('/staff/voices', { body: request }));
}

export function updateVoice(id: string, request: VoiceRequest): Promise<VoiceApiResult<Voice>> {
  return settle(() =>
    getApiClient().PUT('/staff/voices/{id}', { params: { path: { id } }, body: request }),
  );
}

// The server soft-deletes: the voice stays referenced by lessons and child profiles.
export function deactivateVoice(id: string): Promise<VoiceApiResult<void>> {
  return settle(async () => {
    const result = await getApiClient().DELETE('/staff/voices/{id}', { params: { path: { id } } });
    return { data: undefined, error: result.error, response: result.response };
  });
}
