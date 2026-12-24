import { describe, expect, it } from 'vitest';

import { taughtLanguage } from './taught-language';

describe('taughtLanguage', () => {
  it.each([
    ['language', 'vi', 'vi'],
    ['language', undefined, 'en'],
    ['language', null, 'en'],
    ['math', undefined, undefined],
    ['math', 'vi', 'vi'],
    ['math', 'unknown', undefined],
  ])('%s with %s teaches %s', (island, levelLanguage, expected) => {
    expect(taughtLanguage(island, levelLanguage)).toBe(expected);
  });
});
