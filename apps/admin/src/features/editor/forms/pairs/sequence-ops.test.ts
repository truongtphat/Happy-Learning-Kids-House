import type { SequenceItem } from '@dreamylearn/lesson-schema';
import { describe, expect, it } from 'vitest';

import { addItem, MAX_ITEMS, MIN_ITEMS, moveItem, removeItem } from './sequence-ops';

const THREE_ITEMS: SequenceItem[] = [
  { id: 's1', label: 'first' },
  { id: 's2', label: 'second' },
  { id: 's3', label: 'third' },
];

const ids = (items: SequenceItem[]) => items.map((item) => item.id);

describe('addItem', () => {
  it('adds an item with a unique id and stops at five', () => {
    const four = addItem(THREE_ITEMS);
    const five = addItem(four);

    expect(ids(four)).toEqual(['s1', 's2', 's3', 's4']);
    expect(five).toHaveLength(MAX_ITEMS);
    expect(addItem(five)).toBe(five);
  });
});

describe('removeItem', () => {
  it('removes the named item', () => {
    const four = addItem(THREE_ITEMS);

    expect(ids(removeItem(four, 's2'))).toEqual(['s1', 's3', 's4']);
  });

  it('keeps the minimum of three items', () => {
    expect(removeItem(THREE_ITEMS, 's1')).toBe(THREE_ITEMS);
    expect(MIN_ITEMS).toBe(3);
  });
});

describe('moveItem', () => {
  it('moves an item later and keeps every id with its item', () => {
    const moved = moveItem(THREE_ITEMS, 's1', 1);

    expect(ids(moved)).toEqual(['s2', 's1', 's3']);
    expect(moved.find((item) => item.id === 's1')?.label).toBe('first');
  });

  it('moves an item earlier', () => {
    expect(ids(moveItem(THREE_ITEMS, 's3', -1))).toEqual(['s1', 's3', 's2']);
  });

  it('returns the same list when the item is already at the edge', () => {
    expect(moveItem(THREE_ITEMS, 's1', -1)).toBe(THREE_ITEMS);
    expect(moveItem(THREE_ITEMS, 's3', 1)).toBe(THREE_ITEMS);
  });

  it('keeps ids unique after a move', () => {
    const moved = moveItem(addItem(THREE_ITEMS), 's4', -1);

    expect(new Set(ids(moved)).size).toBe(moved.length);
  });
});
