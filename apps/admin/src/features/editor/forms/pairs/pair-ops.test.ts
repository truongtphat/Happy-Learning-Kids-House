import type { DragPair } from '@dreamylearn/lesson-schema';
import { describe, expect, it } from 'vitest';

import { addPair, MAX_PAIRS, MIN_PAIRS, removePair } from './pair-ops';

const TWO_PAIRS: DragPair[] = [
  { id: 'p1', item: { label: 'A' }, target: { label: 'a' } },
  { id: 'p2', item: { label: 'B' }, target: { label: 'b' } },
];

describe('addPair', () => {
  it('adds a pair with a unique id and stops at four', () => {
    const three = addPair(TWO_PAIRS);
    const four = addPair(three);

    expect(three.map((pair) => pair.id)).toEqual(['p1', 'p2', 'p3']);
    expect(four).toHaveLength(MAX_PAIRS);
    expect(addPair(four)).toBe(four);
  });

  it('skips an id that is already taken', () => {
    const pairs: DragPair[] = [
      { id: 'p1', item: { label: 'A' }, target: { label: 'a' } },
      { id: 'p3', item: { label: 'B' }, target: { label: 'b' } },
    ];

    const next = addPair(pairs);

    expect(next.map((pair) => pair.id)).toEqual(['p1', 'p3', 'p4']);
  });
});

describe('removePair', () => {
  it('removes the named pair', () => {
    const three = addPair(TWO_PAIRS);

    expect(removePair(three, 'p2').map((pair) => pair.id)).toEqual(['p1', 'p3']);
  });

  it('keeps the minimum of two pairs', () => {
    expect(removePair(TWO_PAIRS, 'p1')).toBe(TWO_PAIRS);
    expect(MIN_PAIRS).toBe(2);
  });

  it('does not change the input list', () => {
    const three = addPair(TWO_PAIRS);
    const snapshot = [...three];

    removePair(three, 'p1');

    expect(three).toEqual(snapshot);
  });
});
