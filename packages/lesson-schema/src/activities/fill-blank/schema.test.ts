import { describe, expect, it } from 'vitest';

import { buildLessonPack } from '../../testing/build-lesson-pack';
import { validateLessonPack } from '../../validate';
import { fillBlankAuthoring } from './authoring';
import type { FillBlankActivity } from './schema';

function problems(patch: Partial<FillBlankActivity>): string[] {
  const activity = { ...fillBlankAuthoring.sample, ...patch };
  const result = validateLessonPack(buildLessonPack({ activities: [activity] }));
  return result.ok ? [] : result.errors.map((error) => error.replace('activities.0.', ''));
}

const oneBlank = [{ id: 'b1', answer: 'a' }];

describe('the rules of filling in blanks', () => {
  it('accepts another order of the blanks in the other language', () => {
    expect(problems({ text: { en: '{b1} and {b2}', vi: '{b2} và {b1}' } })).toEqual([]);
  });

  it.each([
    ['missing', { en: 'The {b1} can fly.', vi: '{b1} {b2}' }, 'text.en: must have each blank once'],
    ['twice', { en: '{b1} {b1} {b2}' }, 'text.en: must have each blank once'],
    ['unknown', { en: '{b1} {b2} {b9}' }, 'text.en: has an unknown blank'],
    [
      'only in one language',
      { en: '{b1} {b2}', vi: '{b1} biết bay.' },
      'text.vi: must have each blank once',
    ],
  ])('refuses a blank that is %s', (_, text, problem) => {
    expect(problems({ text })).toEqual([problem]);
  });

  it('refuses one tile, and seven', () => {
    const seven = ['c', 'd', 'e', 'f', 'g'];
    expect(problems({ text: '{b1}', blanks: oneBlank, extra: [] })).toEqual([
      'extra: must have 2 to 6 tiles',
    ]);
    expect(problems({ extra: seven })).toEqual(['extra: must have 2 to 6 tiles']);
  });

  it('refuses more than one letter on a tile, but not a letter with a mark', () => {
    const letters = { input: 'letters', text: 'm{b1}o', blanks: oneBlank } as const;
    expect(problems({ ...letters, extra: ['e\u0300', 'ữ'] })).toEqual([]);
    expect(problems({ ...letters, extra: ['ch'] })).toEqual(['extra.0: must be one letter']);
  });

  it.each(['1000', '-1', '1.5', 'ten'])('refuses %s as a number', (answer) => {
    const blanks = [{ id: 'b1', answer }];
    expect(problems({ input: 'number', text: '{b1}', blanks, extra: undefined })).toEqual([
      'blanks.0.answer: must be a number from 0 to 999',
    ]);
  });

  it('refuses tiles and a second blank with the number pad', () => {
    const blanks = [
      { id: 'b1', answer: '1' },
      { id: 'b2', answer: '2' },
    ];
    expect(problems({ input: 'number', blanks, extra: ['3'] })).toEqual([
      'blanks: must have one blank for a number',
      'extra: must have no extra tiles for a number',
    ]);
  });
});
