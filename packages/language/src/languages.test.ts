import { describe, expect, it } from 'vitest';

import { isLanguage, LANGUAGES, otherLanguage, toLanguage } from './languages';

describe('toLanguage', () => {
  it.each([
    ['en', 'en'],
    ['vi', 'vi'],
    ['fr', 'en'],
    ['VI', 'en'],
    ['', 'en'],
    [null, 'en'],
    [undefined, 'en'],
  ])('reads %s as %s', (value, expected) => {
    expect(toLanguage(value)).toBe(expected);
  });
});

describe('isLanguage', () => {
  it('knows the list and nothing else', () => {
    expect(LANGUAGES.every(isLanguage)).toBe(true);
    expect(['fr', 'VI', '', null, undefined, 1].some(isLanguage)).toBe(false);
  });
});

describe('otherLanguage', () => {
  it('goes around the whole list', () => {
    const visited = LANGUAGES.map(otherLanguage);
    expect(new Set(visited)).toEqual(new Set(LANGUAGES));
    expect(otherLanguage('en')).toBe('vi');
    expect(otherLanguage('vi')).toBe('en');
  });
});
