import { describe, expect, it } from 'vitest';

import { shortAnswerAnswer } from './answer';
import { shortAnswerAuthoring } from './authoring';
import { cleanAnswer, withoutMarks } from './clean-answer';

describe('cleanAnswer', () => {
  it.each([
    ['capitals', 'Con Dê', 'con dê'],
    ['extra spaces', '  con   dê ', 'con dê'],
    ['a stop at the end', 'con dê.', 'con dê'],
    ['several signs at the end', 'con dê ?!', 'con dê'],
    ['the place of the tone', 'hoà', 'hòa'],
    ['the place of the tone, with another mark', 'thuỷ', 'thủy'],
    ['ê as one or as two characters', 'd\u00ea', 'de\u0302'],
    ['two marks in either order', 'be\u0302\u0323nh', 'be\u0323\u0302nh'],
  ])('ignores %s', (_, typed, right) => {
    expect(cleanAnswer(typed)).toBe(cleanAnswer(right));
  });

  it.each([
    ['dê', 'de'],
    ['dê', 'đê'],
    ['má', 'mà'],
    ['mưa', 'mua'],
    ['a goat', 'agoat'],
  ])('keeps %s and %s apart', (first, second) => {
    expect(cleanAnswer(first)).not.toBe(cleanAnswer(second));
  });

  it('is empty when nothing but signs was typed', () => {
    expect(cleanAnswer(' ... ')).toBe('');
  });

  it('takes away every mark on request', () => {
    expect(withoutMarks('Đường phố')).toBe('duong pho');
  });
});

describe('the answer in words', () => {
  const { isComplete, isCorrect, retryHelp, isOwnWords } = shortAnswerAnswer;
  const activity = shortAnswerAuthoring.sample;
  const ownWords = { ...activity, accepted: undefined, sample: { en: 'I like to swim.' } };

  it('is right when it is one of the accepted ones, in the language of the question', () => {
    expect(isCorrect(activity, 'A goat.', 'en')).toBe(true);
    expect(isCorrect(activity, 'Con dê', 'vi')).toBe(true);
    expect(isCorrect(activity, 'goat', 'vi')).toBe(false);
  });

  it('helps only when nothing but the marks is wrong', () => {
    for (const typed of ['de', 'đê', 'con dé'])
      expect(retryHelp?.(activity, typed, 'vi')).toEqual({ kind: 'marks' });
    expect(retryHelp?.(activity, 'bò', 'vi')).toBeUndefined();
  });

  it('is never wrong in own words, but must say something', () => {
    expect(isOwnWords?.(activity)).toBe(false);
    expect(isOwnWords?.(ownWords)).toBe(true);
    expect(isCorrect(ownWords, 'Sleep', 'en')).toBe(true);
    expect(isComplete(ownWords, ' . ')).toBe(false);
  });
});
