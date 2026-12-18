import type { Activity, LessonPack } from '@dreamylearn/lesson-schema';
import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import { applyArt } from './apply-art';

const FEEDBACK = {
  correct: { en: 'Great job!', vi: 'Giỏi lắm!' },
  retry: { en: 'Try again', vi: 'Thử lại nhé' },
};

const PROMPT = { en: 'Pick one', vi: 'Chọn một' };

function lessonWith(activities: Activity[]): LessonPack {
  return buildLessonPack({ lessonId: 'lang-words-01', activities });
}

function tapChoice(): Activity {
  return {
    id: 't1',
    type: 'tap-choice',
    prompt: PROMPT,
    choices: [
      { id: 'c1', label: 'Cat', symbol: '🐱', correct: true },
      { id: 'c2', label: 'Dog', symbol: '🐶' },
    ],
    feedback: FEEDBACK,
  };
}

function oneItemPerType(): Activity[] {
  return [
    tapChoice(),
    {
      id: 'l1',
      type: 'listen-and-pick',
      prompt: PROMPT,
      targetAudio: { en: { 'voice-emma-gb': 'fish.webm' } },
      targetCaption: { en: 'fish', vi: 'cá' },
      choices: [
        { id: 'c1', label: 'Fish', symbol: '🐟', correct: true },
        { id: 'c2', label: 'Sun', symbol: '☀️' },
      ],
      feedback: FEEDBACK,
    } as Activity,
    {
      id: 'd1',
      type: 'drag-match',
      prompt: PROMPT,
      pairs: [
        {
          id: 'p1',
          item: { label: 'Cow', symbol: '🐮' },
          target: { label: 'Milk', symbol: '🥛' },
        },
        {
          id: 'p2',
          item: { label: 'Bee', symbol: '🐝' },
          target: { label: 'Honey', symbol: '🍯' },
        },
      ],
      feedback: FEEDBACK,
    } as Activity,
    {
      id: 's1',
      type: 'sequence',
      prompt: PROMPT,
      items: [
        { id: 'i1', label: 'Egg', symbol: '🥚' },
        { id: 'i2', label: 'Hen', symbol: '🐔' },
        { id: 'i3', label: 'Chick', symbol: '🐥' },
      ],
      feedback: FEEDBACK,
    } as Activity,
    {
      id: 'n1',
      type: 'count-objects',
      prompt: PROMPT,
      object: { label: 'Apple', symbol: '🍎' },
      count: 3,
      choices: [2, 3],
      feedback: FEEDBACK,
    } as Activity,
  ];
}

describe('applyArt', () => {
  it('sets image where the slug is available', () => {
    const { lesson, used } = applyArt(lessonWith([tapChoice()]), new Set(['cat']));
    const [activity] = lesson.activities;
    expect(activity?.type === 'tap-choice' && activity.choices[0]).toMatchObject({
      label: 'Cat',
      symbol: '🐱',
      image: 'cat.webp',
    });
    expect(used).toEqual(['cat']);
  });

  it('leaves items without art alone', () => {
    const input = lessonWith([tapChoice()]);
    const { lesson, used } = applyArt(input, new Set(['bird']));
    expect(lesson).toEqual(input);
    expect(used).toEqual([]);
  });

  it('does not mutate its input', () => {
    const input = lessonWith([tapChoice()]);
    const snapshot = structuredClone(input);
    applyArt(input, new Set(['cat']));
    expect(input).toEqual(snapshot);
  });

  it('is idempotent', () => {
    const first = applyArt(lessonWith([tapChoice()]), new Set(['cat']));
    const second = applyArt(first.lesson, new Set(['cat']));
    expect(second.lesson).toEqual(first.lesson);
    expect(second.used).toEqual([]);
  });

  it('covers every activity type', () => {
    const { lesson, used } = applyArt(
      lessonWith(oneItemPerType()),
      new Set(['cat', 'fish', 'cow', 'milk', 'bee', 'honey', 'egg', 'hen', 'chick', 'apple']),
    );
    const images = JSON.stringify(lesson).match(/"image":"[^"]+"/g) ?? [];
    expect(images).toHaveLength(10);
    expect(used).toHaveLength(10);
  });
});
