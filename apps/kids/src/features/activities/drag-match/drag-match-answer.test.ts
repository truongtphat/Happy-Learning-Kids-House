import { isMatchComplete, isMatchCorrect } from '@dreamylearn/lesson-schema';
import { describe, expect, it } from 'vitest';

import { placeItem, removeFromTarget } from './drag-match-answer';

describe('drag-match answer rules', () => {
  it('places an item', () => {
    expect(placeItem({}, 'p1', 'p2')).toEqual({ p1: 'p2' });
  });

  it('a new item sends the old one back', () => {
    expect(placeItem({ p1: 'p2' }, 'p2', 'p2')).toEqual({ p2: 'p2' });
  });

  it('moving an item frees its old target', () => {
    expect(placeItem({ p1: 'p2' }, 'p1', 'p1')).toEqual({ p1: 'p1' });
  });

  it('removes from a target', () => {
    expect(removeFromTarget({ p1: 'p2' }, 'p2')).toEqual({});
  });

  it('is complete and correct', () => {
    expect(isMatchComplete(['p1', 'p2'], { p1: 'p2' })).toBe(false);
    expect(isMatchCorrect(['p1', 'p2'], { p1: 'p1', p2: 'p2' })).toBe(true);
    expect(isMatchCorrect(['p1', 'p2'], { p1: 'p2', p2: 'p1' })).toBe(false);
  });
});
