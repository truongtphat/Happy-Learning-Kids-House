import type { FillBlankActivity } from '@dreamylearn/lesson-schema';
import { ACTIVITY_AUTHORING } from '@dreamylearn/lesson-schema/authoring';
import { describe, expect, it } from 'vitest';

import { changeInput, makeBlank, removeBlank } from './blank-ops';

const { create, sample } = ACTIVITY_AUTHORING['fill-blank'];
const started: FillBlankActivity = {
  ...create('a1'),
  text: { en: 'The bird can fly.', vi: 'Chim biết bay.' },
};

function mark(activity: FillBlankActivity, language: 'en' | 'vi', word: string) {
  const text = typeof activity.text === 'string' ? activity.text : activity.text[language]!;
  const start = text.indexOf(word);
  const patch = makeBlank(activity, language, { start, end: start + word.length });
  return patch ? { ...activity, ...patch } : undefined;
}

describe('makeBlank', () => {
  it('gives one blank when a word is marked in each language', () => {
    const both = mark(mark(started, 'vi', 'Chim')!, 'en', 'bird')!;
    expect(both.text).toEqual({ en: 'The {b1} can fly.', vi: '{b1} biết bay.' });
    expect(both.blanks).toEqual([{ id: 'b1', answer: { en: 'bird', vi: 'Chim' } }]);
  });

  it('adds a second blank, with the other language still to do', () => {
    const second = mark(mark(started, 'en', 'bird')!, 'en', 'fly')!;
    expect(second.text).toMatchObject({ en: 'The {b1} can {b2}.' });
    expect(second.blanks[1]).toEqual({ id: 'b2', answer: { en: 'fly' } });
  });

  it('takes the word at the cursor, and leaves out marked spaces', () => {
    expect(makeBlank(started, 'en', { start: 6, end: 6 })?.text).toMatchObject({
      en: 'The {b1} can fly.',
    });
    expect(makeBlank(started, 'en', { start: 3, end: 9 })?.text).toMatchObject({
      en: 'The {b1} can fly.',
    });
  });

  it('takes one letter out of a plain word', () => {
    const letter = mark({ ...started, input: 'letters', text: 'cat' }, 'en', 'a')!;
    expect(letter.text).toBe('c{b1}t');
    expect(letter.blanks).toEqual([{ id: 'b1', answer: 'a' }]);
  });

  it('does nothing without a word, inside a blank, or when all blanks are used', () => {
    expect(makeBlank({ ...started, text: '' }, 'en', { start: 0, end: 0 })).toBeUndefined();
    const one = mark(started, 'en', 'bird')!;
    expect(mark(one, 'en', 'b1')).toBeUndefined();
    expect(mark(one, 'en', '{b1} can')).toBeUndefined();
    expect(mark({ ...one, input: 'number' }, 'en', 'fly')).toBeUndefined();
  });
});

describe('removeBlank', () => {
  it('puts the words back into the sentence', () => {
    expect(removeBlank(sample, 'b1')).toEqual({
      text: { en: 'The bird can fly. The {b2} can swim.', vi: 'Chim biết bay. {b2} biết bơi.' },
      blanks: [sample.blanks[1]],
    });
  });

  it('keeps the last one', () => {
    expect(removeBlank(started, 'b1')).toEqual({});
  });
});

describe('changeInput', () => {
  it('leaves one blank and no tiles for the number pad', () => {
    const number = changeInput(sample, 'number');
    expect(number).toMatchObject({ input: 'number', blanks: [sample.blanks[0]] });
    expect(number.extra).toBeUndefined();
    expect(number.text).toMatchObject({ en: 'The {b1} can fly. The fish can swim.' });
  });

  it('asks for a second tile when it comes back', () => {
    const number = { ...sample, ...changeInput(sample, 'number') };
    expect(changeInput(number, 'words').extra).toHaveLength(1);
    expect(changeInput(sample, 'letters').extra).toEqual(sample.extra);
  });
});
