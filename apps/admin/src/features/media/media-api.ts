import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../shared/api/api-client';
import { staffCall, type StaffResult } from '../session/staff-call';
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

export type MediaApiResult<T> = StaffResult<T>;

export function listMedia(filters: MediaFilters): Promise<MediaApiResult<MediaAsset[]>> {
  return staffCall(() =>
    getApiClient().GET('/staff/media', {
      params: { query: { Kind: filters.kind, Locale: filters.locale } },
    }),
  );
}

// Files need the access token, so an <img> or <audio> cannot load them by address.
export function getMediaFile(mediaId: string): Promise<MediaApiResult<Blob>> {
  return staffCall<Blob>(async () => {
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
  return staffCall(() => getApiClient().POST('/staff/media', { body: body as never }));
}
