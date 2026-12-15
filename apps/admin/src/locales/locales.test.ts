import en from './en.json';
import vi from './vi.json';

function flattenKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe('locales', () => {
  it('vi has every key that en has', () => {
    expect(flattenKeys(vi).sort()).toEqual(flattenKeys(en).sort());
  });
});
