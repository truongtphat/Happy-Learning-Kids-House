import { describe, expect, it } from 'vitest';

import { localize } from './localize';

describe('localize', () => {
  it('keeps plain text as is', () => {
    expect(localize('B', 'vi')).toBe('B');
  });

  it('picks the language', () => {
    expect(localize({ en: 'cat', vi: 'con mèo' }, 'vi')).toBe('con mèo');
  });

  it('falls back to English', () => {
    expect(localize({ en: 'cat' }, 'vi')).toBe('cat');
  });

  it('empty for undefined', () => {
    expect(localize(undefined, 'en')).toBe('');
  });
});
