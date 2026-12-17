import type { Choice } from '@dreamylearn/lesson-schema';
import { describe, expect, it } from 'vitest';

import {
  addChoice,
  addNumberChoice,
  clampInteger,
  ensureCountInChoices,
  removeChoice,
  setCorrect,
} from './choice-ops';

const TWO_CHOICES: Choice[] = [
  { id: 'c1', label: 'A', correct: true },
  { id: 'c2', label: 'B', correct: false },
];

describe('addChoice', () => {
  it('adds a choice with a unique id and stops at four', () => {
    const three = addChoice(TWO_CHOICES);
    const four = addChoice(three);
    const capped = addChoice(four);

    expect(three).toHaveLength(3);
    expect(four).toHaveLength(4);
    expect(capped).toBe(four);
    expect(new Set(four.map((choice) => choice.id)).size).toBe(4);
  });

  it('does not reuse an id that is still in use after a removal', () => {
    const withGap: Choice[] = [
      { id: 'c1', label: 'A', correct: true },
      { id: 'c3', label: 'B', correct: false },
      { id: 'c4', label: 'C', correct: false },
    ];
    const added = addChoice(withGap);

    expect(new Set(added.map((choice) => choice.id)).size).toBe(4);
  });
});

describe('removeChoice', () => {
  it('stops at two choices', () => {
    expect(removeChoice(TWO_CHOICES, 'c2')).toBe(TWO_CHOICES);
  });

  it('keeps exactly one correct answer when the correct choice is removed', () => {
    const three: Choice[] = [...TWO_CHOICES, { id: 'c3', label: 'C', correct: false }];
    const next = removeChoice(three, 'c1');

    expect(next.map((choice) => choice.id)).toEqual(['c2', 'c3']);
    expect(next.filter((choice) => choice.correct === true)).toHaveLength(1);
  });
});

describe('setCorrect', () => {
  it('leaves exactly one correct choice', () => {
    const next = setCorrect(TWO_CHOICES, 'c2');

    expect(next.filter((choice) => choice.correct === true).map((choice) => choice.id)).toEqual([
      'c2',
    ]);
  });
});

describe('ensureCountInChoices', () => {
  it('appends the count when it is missing and there is room', () => {
    expect(ensureCountInChoices([2, 3], 5)).toEqual([2, 3, 5]);
  });

  it('replaces the last choice when the list is full', () => {
    expect(ensureCountInChoices([1, 2, 3, 4], 9)).toEqual([1, 2, 3, 9]);
  });

  it('keeps the list when the count is already present', () => {
    const choices = [2, 3];
    expect(ensureCountInChoices(choices, 3)).toBe(choices);
  });
});

describe('addNumberChoice', () => {
  it('adds the first unused number and stops at four', () => {
    expect(addNumberChoice([0, 1])).toEqual([0, 1, 2]);
    expect(addNumberChoice([0, 1, 2, 3])).toEqual([0, 1, 2, 3]);
  });
});

describe('clampInteger', () => {
  it('clamps to the range and rounds', () => {
    expect(clampInteger(25, 0, 20)).toBe(20);
    expect(clampInteger(-3, 0, 20)).toBe(0);
    expect(clampInteger(2.6, 0, 20)).toBe(3);
    expect(clampInteger(Number.NaN, 1, 10)).toBe(1);
  });
});
