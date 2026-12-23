import { describe, expect, it } from 'vitest';

import { labelSize } from './label-size';

const items = (...labels: string[]) => labels.map((label) => ({ label }));

describe('labelSize', () => {
  it('is large when every label is short', () => {
    expect(labelSize(items('1', '10', 'cat'), 'en')).toBe('large');
  });

  it('gives a set with one longer word the same size everywhere', () => {
    expect(labelSize(items('cat', 'dog', 'fish'), 'en')).toBe('medium');
    expect(labelSize(items('bánh', 'canh', 'chuông'), 'vi')).toBe('medium');
  });

  it('stays normal for more words than fit in a row, long words and phrases', () => {
    expect(labelSize(items('cat', 'dog', 'fish', 'bird'), 'en')).toBe('normal');
    expect(labelSize(items('cat', 'elephant'), 'en')).toBe('normal');
    expect(labelSize(items('5 cm', '6 cm'), 'en')).toBe('normal');
  });

  it('looks at the language on screen', () => {
    const cat = [{ label: { en: 'cat', vi: 'con mèo' } }];
    expect(labelSize(cat, 'en')).toBe('large');
    expect(labelSize(cat, 'vi')).toBe('normal');
  });

  it('keeps names under pictures small', () => {
    expect(labelSize([{ label: 'cat', symbol: '🐱' }], 'en')).toBe('normal');
  });
});
