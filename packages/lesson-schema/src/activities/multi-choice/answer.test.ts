import { describe, expect, it } from 'vitest';

import { multiChoiceAnswer } from './answer';
import { multiChoiceAuthoring } from './authoring';

const { isComplete, isCorrect, retryHelp } = multiChoiceAnswer;
// Right: c1, c3, c5.
const activity = multiChoiceAuthoring.sample;

describe('the answer of multiple choice', () => {
  it('is right with all right ones, in any order', () => {
    expect(isCorrect(activity, ['c5', 'c1', 'c3'], 'en')).toBe(true);
    expect(retryHelp?.(activity, ['c5', 'c1', 'c3'], 'en')).toBeUndefined();
  });

  it.each([
    ['one missing', ['c1', 'c3'], { kind: 'missing', count: 1 }],
    ['two missing', ['c1'], { kind: 'missing', count: 2 }],
    ['one too many', ['c1', 'c2', 'c3', 'c5'], { kind: 'look-again' }],
    ['only wrong ones', ['c2', 'c4'], { kind: 'look-again' }],
    // The marked one comes first; what is missing is said after it is gone.
    ['one wrong and some missing', ['c1', 'c2'], { kind: 'look-again' }],
  ] as const)('is wrong with %s, and says what may help', (_name, answer, help) => {
    expect(isCorrect(activity, [...answer], 'en')).toBe(false);
    expect(retryHelp?.(activity, [...answer], 'en')).toEqual(help);
  });

  it('can be checked from one chosen tile on', () => {
    expect(isComplete(activity, [])).toBe(false);
    expect(isComplete(activity, ['c2'])).toBe(true);
  });
});
