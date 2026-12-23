import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../shared/api/api-client';
import { describeApiError } from '../../shared/api/error-codes';
import { readProblemCodes } from '../../shared/api/problem';
import { withSession } from '../session/session';
import type { MediaKind } from './upload-rules';

export type MediaAsset = components['schemas']['MediaAssetResponse'];

export interface MediaFilters {
  kind?: MediaKind;
  locale?: string;
}

export interface MediaUpload {
  file: File;
  kind: MediaKind;
  name: string;
  /** Only sound has a language. */
  locale?: string;
}

export type MediaApiResult<T> = { ok: true; data: T } | { ok: false; errorKey: string };

type ApiCall<T> = { data?: T; error?: unknown; response: Response };

async function settle<T>(call: () => Promise<ApiCall<T>>): Promise<MediaApiResult<T>> {
  const { data, error, response } = await withSession(call);
  if (data !== undefined) return { ok: true, data };
  return { ok: false, errorKey: describeApiError(response.status, readProblemCodes(error)) };
}

export function listMedia(filters: MediaFilters): Promise<MediaApiResult<MediaAsset[]>> {
  return settle(() =>
    getApiClient().GET('/staff/media', {
      params: { query: { Kind: filters.kind, Locale: filters.locale } },
    }),
  );
}

// Files need the access token, so an <img> or <audio> cannot load them by address.
export function getMediaFile(mediaId: string): Promise<MediaApiResult<Blob>> {
  return settle<Blob>(async () => {
    const result = await getApiClient().GET('/staff/media/{mediaId}/content', {
      params: { path: { mediaId } },
      parseAs: 'blob',
    });
    return {
      data: result.data as Blob | undefined,
      error: result.error,
      response: result.response,
    };
  });
}

// The generated client has no request body for this route, so the multipart form is passed through as-is.
export function uploadMedia(upload: MediaUpload): Promise<MediaApiResult<MediaAsset>> {
  const body = new FormData();
  body.append('kind', upload.kind);
  body.append('name', upload.name);
  if (upload.locale) body.append('locale', upload.locale);
  body.append('file', upload.file);
  return settle(() => getApiClient().POST('/staff/media', { body: body as never }));
}
