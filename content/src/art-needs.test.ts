import type { Activity, LessonPack } from '@dreamylearn/lesson-schema';
import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import { collectArtNeeds } from './art-needs';

const FEEDBACK = {
  correct: { en: 'Great job!', vi: 'Giỏi lắm!' },
  retry: { en: 'Try again', vi: 'Thử lại nhé' },
};

function lessonWith(activities: Activity[]): LessonPack {
  return buildLessonPack({ lessonId: 'lang-words-01', activities });
}

function slugsOf(activities: Activity[]): string[] {
  return collectArtNeeds(lessonWith(activities)).map((need) => need.slug);
}

describe('collectArtNeeds', () => {
  it('finds choices, pairs, sequence items and the counted object', () => {
    const slugs = slugsOf([
      {
        id: 't1',
        type: 'tap-choice',
        prompt: { en: 'Which one is a dog?', vi: 'Đâu là con chó?' },
        choices: [
          { id: 'c1', label: 'Dog', symbol: '🐶', correct: true },
          { id: 'c2', label: 'Cat', symbol: '🐱' },
        ],
        feedback: FEEDBACK,
      },
      {
        id: 'd1',
        type: 'drag-match',
        prompt: { en: 'Match', vi: 'Nối' },
        pairs: [
          {
            id: 'p1',
            item: { label: 'fish', symbol: '🐟' },
            target: { label: 'Fish', symbol: '🐟', hideLabel: true },
          },
          {
            id: 'p2',
            item: { label: 'bird', symbol: '🐦' },
            target: { label: 'Bird', symbol: '🐦', hideLabel: true },
          },
        ],
        feedback: FEEDBACK,
      },
      {
        id: 's1',
        type: 'sequence',
        prompt: { en: 'Put in order', vi: 'Xếp thứ tự' },
        items: [
          { id: 'i1', label: 'Egg', symbol: '🥚' },
          { id: 'i2', label: '1', symbol: '1️⃣' },
          { id: 'i3', label: 'Chick', symbol: '🐥' },
        ],
        feedback: FEEDBACK,
      },
      {
        id: 'n1',
        type: 'count-objects',
        prompt: { en: 'How many apples?', vi: 'Có mấy quả táo?' },
        object: { label: { en: 'apple', vi: 'quả táo' }, symbol: '🍎' },
        count: 3,
        choices: [2, 3, 4],
        feedback: FEEDBACK,
      },
    ]);
    expect([...new Set(slugs)].sort()).toEqual([
      'apple',
      'bird',
      'cat',
      'chick',
      'dog',
      'egg',
      'fish',
    ]);
  });

  it('skips items that already have an image', () => {
    const needs = collectArtNeeds(
      lessonWith([
        {
          id: 't1',
          type: 'tap-choice',
          prompt: { en: 'Pick', vi: 'Chọn' },
          choices: [
            { id: 'c1', label: 'Dog', symbol: '🐶', image: 'dog.webp' },
            { id: 'c2', label: 'Cat', symbol: '🐱' },
          ],
          feedback: FEEDBACK,
        },
      ]),
    );
    expect(needs.map((need) => need.slug)).toEqual(['cat']);
  });

  it('skips digits, single letters and items without a symbol', () => {
    const needs = collectArtNeeds(
      lessonWith([
        {
          id: 't1',
          type: 'tap-choice',
          prompt: { en: 'Pick', vi: 'Chọn' },
          choices: [
            { id: 'c1', label: '3', symbol: '3️⃣' },
            { id: 'c2', label: 'B', symbol: '🅱️' },
            { id: 'c3', label: '2 apples', symbol: '🍎' },
            { id: 'c4', label: 'Star' },
            { id: 'c5', label: 'three dots', symbol: '●●●' },
          ],
          feedback: FEEDBACK,
        },
      ]),
    );
    expect(needs).toEqual([]);
  });

  it('uses the English text of a localized label', () => {
    const needs = collectArtNeeds(
      lessonWith([
        {
          id: 'n1',
          type: 'count-objects',
          prompt: { en: 'How many?', vi: 'Có mấy?' },
          object: { label: { en: 'apple', vi: 'quả táo' }, symbol: '🍎' },
          count: 2,
          choices: [1, 2],
          feedback: FEEDBACK,
        },
      ]),
    );
    expect(needs).toEqual([
      { lessonId: 'lang-words-01', activityId: 'n1', slug: 'apple', label: 'apple', symbol: '🍎' },
    ]);
  });
});
