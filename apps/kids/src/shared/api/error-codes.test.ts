import { describe, expect, it } from 'vitest';

import { describeApiError } from './error-codes';

describe('describeApiError', () => {
  it('mapsKnownCodesToKeys', () => {
    expect(describeApiError(401, ['invalid_credentials'], 'account')).toBe(
      'account.errors.invalid_credentials',
    );
    expect(describeApiError(400, ['invalid_nickname'], 'children')).toBe(
      'children.errors.invalid_nickname',
    );
    expect(describeApiError(400, ['child_limit'], 'children')).toBe('children.errors.child_limit');
  });

  it('mapsPathCodes', () => {
    expect(describeApiError(400, ['invalid_path_title'], 'paths')).toBe(
      'paths.errors.invalid_path_title',
    );
    expect(describeApiError(409, ['path_limit'], 'paths')).toBe('paths.limit');
    expect(describeApiError(500, undefined, 'paths')).toBe('paths.errors.save');
    expect(describeApiError(0, undefined, 'paths')).toBe('account.errors.network');
  });

  it('mapsStatusFallbacks', () => {
    expect(describeApiError(429, undefined, 'account')).toBe('account.errors.tooMany');
    expect(describeApiError(400, ['something_new'], 'account')).toBe('account.errors.generic');
    expect(describeApiError(0, undefined, 'children')).toBe('account.errors.network');
  });
});
