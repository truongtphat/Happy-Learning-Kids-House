import { describe, expect, it } from 'vitest';

import { fillBlankAnswer } from './answer';
import { fillBlankAuthoring } from './authoring';
import type { FillBlankActivity } from './schema';

const { isComplete, isCorrect } = fillBlankAnswer;
const words = fillBlankAuthoring.sample;
const number: FillBlankActivity = {
  ...words,
  input: 'number',
  text: '7 + 5 = {b1}',
  blanks: [{ id: 'b1', answer: '12' }],
  extra: undefined,
};

describe('the answer of filling in blanks', () => {
  it('is right with each word in its place, in the language of the question', () => {
    expect(isCorrect(words, { b1: 'bird', b2: 'fish' }, 'en')).toBe(true);
    expect(isCorrect(words, { b1: 'Chim', b2: 'Cá' }, 'vi')).toBe(true);
    expect(isCorrect(words, { b1: 'bird', b2: 'fish' }, 'vi')).toBe(false);
  });

  it('is wrong with one wrong word, and complete all the same', () => {
    const answer = { b1: 'lamp', b2: 'fish' };
    expect(isComplete(words, answer)).toBe(true);
    expect(isCorrect(words, answer, 'en')).toBe(false);
  });

  it('is not complete while a blank is empty', () => {
    expect(isComplete(words, { b1: 'bird' })).toBe(false);
    expect(isComplete(words, { b1: 'bird', b2: '' })).toBe(false);
  });

  it('lets two equal tiles swap', () => {
    const answer = (letter: string) => ({ id: letter, answer: 'a' });
    const banana = { ...words, text: 'b{x}n{y}na', blanks: [answer('x'), answer('y')] };
    expect(isCorrect(banana, { y: 'a', x: 'a' }, 'en')).toBe(true);
  });

  it('knows a mark written as one or as two characters', () => {
    const cat = { ...words, text: 'm{b1}o', blanks: [{ id: 'b1', answer: 'e\u0300' }] };
    expect(isCorrect(cat, { b1: '\u00e8' }, 'vi')).toBe(true);
    expect(isCorrect(cat, { b1: 'e' }, 'vi')).toBe(false);
  });

  it('compares numbers by value', () => {
    expect(isCorrect(number, { b1: '12' }, 'en')).toBe(true);
    expect(isCorrect(number, { b1: '012' }, 'en')).toBe(true);
    expect(isCorrect(number, { b1: '21' }, 'en')).toBe(false);
    expect(isCorrect(number, {}, 'en')).toBe(false);
  });
});
