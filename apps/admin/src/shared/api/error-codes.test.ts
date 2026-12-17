import { describe, expect, it } from 'vitest';

import { describeApiError } from './error-codes';

describe('describeApiError', () => {
  it('mapsKnownCodesToKeys', () => {
    expect(describeApiError(401, ['invalid_credentials'])).toBe('errors.invalid_credentials');
    expect(describeApiError(400, ['invalid_email'])).toBe('errors.invalid_request');
    expect(describeApiError(400, ['missing_credentials'])).toBe('errors.invalid_request');
  });

  it('mapsMediaUploadCodes', () => {
    expect(describeApiError(400, ['unsupported_media'])).toBe('errors.unsupported_media');
    expect(describeApiError(413, ['file_too_large'])).toBe('errors.file_too_large');
    expect(describeApiError(400, ['missing_file'])).toBe('errors.missing_file');
    expect(describeApiError(400, ['invalid_kind'])).toBe('errors.invalid_kind');
    expect(describeApiError(400, ['invalid_locale'])).toBe('errors.invalid_locale');
    expect(describeApiError(400, ['voice_not_found'])).toBe('errors.voice_not_found');
  });

  it('mapsUnknownCodesAndStatuses', () => {
    expect(describeApiError(400, ['something_new'])).toBe('errors.generic');
    expect(describeApiError(500, undefined)).toBe('errors.generic');
    expect(describeApiError(429, undefined)).toBe('errors.rate_limited');
    expect(describeApiError(0, undefined)).toBe('errors.offline');
  });
});
