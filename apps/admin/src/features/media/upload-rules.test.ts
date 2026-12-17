import { describe, expect, it } from 'vitest';

import { checkUploadFile, MEDIA_SIZE_LIMIT_BYTES } from './upload-rules';

const MB = 1024 * 1024;

describe('checkUploadFile', () => {
  it('allows an image exactly at the 2 MB limit and refuses one byte more', () => {
    expect(checkUploadFile({ size: 2 * MB, type: 'image/png' }, 'image')).toBeUndefined();
    expect(checkUploadFile({ size: 2 * MB + 1, type: 'image/png' }, 'image')).toBe(
      'file_too_large',
    );
  });

  it('allows audio up to 3 MB and refuses larger files', () => {
    expect(MEDIA_SIZE_LIMIT_BYTES.audio).toBe(3 * MB);
    expect(checkUploadFile({ size: 3 * MB, type: 'audio/mpeg' }, 'audio')).toBeUndefined();
    expect(checkUploadFile({ size: 3 * MB + 1, type: 'audio/mpeg' }, 'audio')).toBe(
      'file_too_large',
    );
  });

  it('refuses a type that does not match the chosen kind', () => {
    expect(checkUploadFile({ size: 1000, type: 'audio/mpeg' }, 'image')).toBe('unsupported_media');
    expect(checkUploadFile({ size: 1000, type: 'image/gif' }, 'image')).toBe('unsupported_media');
    expect(checkUploadFile({ size: 1000, type: 'image/png' }, 'audio')).toBe('unsupported_media');
  });

  it('refuses an empty file', () => {
    expect(checkUploadFile({ size: 0, type: 'image/png' }, 'image')).toBe('missing_file');
  });
});
