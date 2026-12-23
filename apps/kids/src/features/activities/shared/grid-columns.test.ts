import type { Choice } from '@dreamylearn/lesson-schema';
import { describe, expect, it } from 'vitest';

import { gridColumns } from './grid-columns';

const choices = (...labels: string[]): Choice[] =>
  labels.map((label, index) => ({ id: `c${index}`, label }));

describe('gridColumns', () => {
  it('keeps short answers in one row', () => {
    expect(gridColumns(choices('58', '79', '85', '67'), 'en')).toBe('grid-cols-4');
    expect(gridColumns(choices('bánh', 'canh', 'chanh'), 'vi')).toBe('grid-cols-3');
  });

  it('uses two rows on a narrow screen for four pictures or longer words', () => {
    const narrow = /^grid-cols-2 /;
    expect(gridColumns(choices('six', 'seven', 'eight', 'nine'), 'en')).toMatch(narrow);
    expect(
      gridColumns(
        choices('a', 'b', 'c', 'd').map((choice) => ({ ...choice, symbol: '🐱' })),
        'en',
      ),
    ).toMatch(narrow);
  });

  it('gives long words two rows on the card of a scene, one row on a sideways phone', () => {
    expect(gridColumns(choices('plane', 'robot', 'question', 'sun'), 'en')).toBe(
      'grid-cols-2 @min-[54rem]:grid-cols-4 sideways-phone:grid-cols-4',
    );
  });

  it('puts three long words below each other on a narrow screen', () => {
    expect(gridColumns(choices('Thursday', 'Sunday', 'Saturday'), 'en')).toMatch(/^grid-cols-1 /);
    expect(gridColumns(choices('Monday', 'Tuesday', 'Sunday'), 'en')).toMatch(/^grid-cols-1 /);
  });

  it('counts the longest word, not the phrase', () => {
    expect(gridColumns(choices('Thứ Năm', 'Chủ nhật', 'Thứ Bảy'), 'vi')).toBe('grid-cols-3');
  });
});
