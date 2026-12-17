import { describe, expect, it } from 'vitest';

import { seededShuffle } from './seeded-shuffle';

describe('seededShuffle', () => {
  it('same seed, same order', () => {
    expect(seededShuffle(['a', 'b', 'c', 'd'], 'd1')).toEqual(
      seededShuffle(['a', 'b', 'c', 'd'], 'd1'),
    );
  });

  it('keeps every item', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    expect([...seededShuffle(items, 'seed')].sort()).toEqual([...items].sort());
  });

  it('does not keep the answer order', () => {
    const items = ['1', '2', '3'];
    for (let index = 1; index <= 20; index += 1) {
      expect(seededShuffle(items, `s${index}`)).not.toEqual(items);
    }
  });

  it('handles one and zero items', () => {
    expect(seededShuffle([], 'x')).toEqual([]);
    expect(seededShuffle(['x'], 'x')).toEqual(['x']);
  });
});
