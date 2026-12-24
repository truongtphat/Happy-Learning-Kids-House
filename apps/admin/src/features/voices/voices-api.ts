import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../shared/api/api-client';
import { staffCall, type StaffResult } from '../session/staff-call';
import type { VoiceRequest } from './voice-form-rules';

export type Voice = components['schemas']['VoiceResponse'];

export type VoiceApiResult<T> = StaffResult<T>;

export function listVoices(): Promise<VoiceApiResult<Voice[]>> {
  return staffCall(() => getApiClient().GET('/staff/voices'));
}

export function createVoice(request: VoiceRequest): Promise<VoiceApiResult<Voice>> {
  return staffCall(() => getApiClient().POST('/staff/voices', { body: request }));
}

export function updateVoice(id: string, request: VoiceRequest): Promise<VoiceApiResult<Voice>> {
  return staffCall(() =>
    getApiClient().PUT('/staff/voices/{id}', { params: { path: { id } }, body: request }),
  );
}

// The server soft-deletes: the voice stays referenced by lessons and child profiles.
export function deactivateVoice(id: string): Promise<VoiceApiResult<void>> {
  return staffCall(async () => {
    const result = await getApiClient().DELETE('/staff/voices/{id}', { params: { path: { id } } });
    return { data: undefined, error: result.error, response: result.response };
  });
}
