import { describe, expect, it } from 'vitest';

import { sortGroupsAnswer } from './answer';
import { sortGroupsAuthoring } from './authoring';

const { isComplete, isCorrect } = sortGroupsAnswer;
const activity = sortGroupsAuthoring.sample;
const right = Object.fromEntries(activity.items.map(({ id, group }) => [id, group]));

describe('the answer of sorting into groups', () => {
  it('is right when every item is in its group', () => {
    expect(isComplete(activity, right)).toBe(true);
    expect(isCorrect(activity, right, 'en')).toBe(true);
  });

  it('is wrong with one item in another group', () => {
    const answer = { ...right, i1: 'g2' };
    expect(isComplete(activity, answer)).toBe(true);
    expect(isCorrect(activity, answer, 'en')).toBe(false);
  });

  it('is not complete while an item is left', () => {
    const answer = { i2: 'g2', i3: 'g2', i4: 'g1' };
    expect(isComplete(activity, answer)).toBe(false);
    expect(isCorrect(activity, answer, 'en')).toBe(false);
  });
});
