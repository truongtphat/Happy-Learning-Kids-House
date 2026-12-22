import { describe, expect, it } from 'vitest';

import { hasLargeLabels } from './large-labels';

const items = (...labels: string[]) => labels.map((label) => ({ label }));

describe('hasLargeLabels', () => {
  it('is large when every label is short', () => {
    expect(hasLargeLabels(items('1', '10', 'cat'), 'en')).toBe(true);
  });

  it('gives a set with one longer word the same size everywhere', () => {
    expect(hasLargeLabels(items('cat', 'dog', 'fish'), 'en')).toBe(false);
  });

  it('looks at the language on screen', () => {
    const cat = [{ label: { en: 'cat', vi: 'con mèo' } }];
    expect(hasLargeLabels(cat, 'en')).toBe(true);
    expect(hasLargeLabels(cat, 'vi')).toBe(false);
  });

  it('keeps names under pictures small', () => {
    expect(hasLargeLabels([{ label: 'cat', symbol: '🐱' }], 'en')).toBe(false);
  });
});
