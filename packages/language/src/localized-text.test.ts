import { describe, expect, it } from 'vitest';

import { allTexts, localize } from './localized-text';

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

  it('is empty for undefined', () => {
    expect(localize(undefined, 'en')).toBe('');
  });
});

describe('allTexts', () => {
  it('lists every language the text has', () => {
    expect(allTexts({ en: 'cat', vi: 'con mèo' })).toEqual(['cat', 'con mèo']);
    expect(allTexts({ en: 'cat' })).toEqual(['cat']);
    expect(allTexts('B')).toEqual(['B']);
  });
});
