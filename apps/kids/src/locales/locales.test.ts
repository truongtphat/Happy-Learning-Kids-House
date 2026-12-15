import { describe, expect, it } from 'vitest';

import en from './en.json';
import vi from './vi.json';

type LocaleTree = { [key: string]: string | LocaleTree };

function flattenKeys(tree: LocaleTree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string' ? [path] : flattenKeys(value, path);
  });
}

describe('locales', () => {
  it('vi has every key that en has', () => {
    expect(new Set(flattenKeys(vi))).toEqual(new Set(flattenKeys(en)));
  });
});
