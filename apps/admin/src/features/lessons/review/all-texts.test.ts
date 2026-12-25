import { ACTIVITY_TYPES } from '@dreamylearn/lesson-schema';
import { ACTIVITY_AUTHORING, authoringOf } from '@dreamylearn/lesson-schema/authoring';
import { describe, expect, it } from 'vitest';

import { textsOf } from './all-texts';
import { correctAnswer } from './correct-answer';

describe('textsOf', () => {
  it.each(ACTIVITY_TYPES)('lists every text an author can write in %s', (type) => {
    const { sample } = ACTIVITY_AUTHORING[type];
    const paths = textsOf(sample).map(({ path }) => path);
    const written = authoringOf(type)
      .texts(sample)
      .filter(({ value }) => value !== undefined)
      .map(({ field }) => field);

    expect(paths).toEqual(
      expect.arrayContaining(['prompt', 'feedback.correct', 'feedback.retry', ...written]),
    );
  });

  it('shows a text in a field nobody knows, and one in a single language', () => {
    expect(
      textsOf({ secretNote: 'call me', prompt: { vi: 'Chỉ tiếng Việt' }, id: 'a1', count: 3 }),
    ).toEqual([
      { path: 'secretNote', texts: 'call me' },
      { path: 'prompt', texts: { vi: 'Chỉ tiếng Việt' } },
    ]);
  });

  it('joins several answers of a language', () => {
    expect(textsOf({ accepted: { en: ['cat', 'kitten'], vi: ['mèo'] } })).toEqual([
      { path: 'accepted', texts: { en: 'cat / kitten', vi: 'mèo' } },
    ]);
  });
});

describe('correctAnswer', () => {
  it.each(ACTIVITY_TYPES)('has words for %s', (type) => {
    const { sample } = ACTIVITY_AUTHORING[type];
    const isOwnWords = sample.type === 'short-answer' && !sample.accepted;
    expect(correctAnswer(sample, 'en').join('').length > 0).toBe(!isOwnWords);
  });

  it('names what belongs together', () => {
    const feedback = { correct: { en: 'Yes' }, retry: { en: 'Again' } };
    expect(
      correctAnswer(
        {
          id: 'a',
          type: 'sort-groups',
          prompt: { en: 'Sort' },
          feedback,
          groups: [
            { id: 'g1', label: { en: 'Fruit', vi: 'Trái cây' } },
            { id: 'g2', label: { en: 'Animals', vi: 'Con vật' } },
          ],
          items: [
            { id: 'i1', label: { en: 'apple', vi: 'táo' }, group: 'g1' },
            { id: 'i2', label: { en: 'dog', vi: 'chó' }, group: 'g2' },
            { id: 'i3', label: { en: 'pear', vi: 'lê' }, group: 'g1' },
          ],
        },
        'vi',
      ),
    ).toEqual(['Trái cây: táo, lê', 'Con vật: chó']);
  });
});
