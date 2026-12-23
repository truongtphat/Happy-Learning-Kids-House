import { describe, expect, it } from 'vitest';

import { addLesson, MAX_LESSONS, moveLesson, needsMixHint, removeLesson } from './path-draft';

const many = (count: number) => Array.from({ length: count }, (_, index) => `lesson-${index}`);

describe('addLesson', () => {
  it('adds at the end, and each lesson only once', () => {
    expect(addLesson(['a'], 'b')).toEqual(['a', 'b']);
    expect(addLesson(['a', 'b'], 'a')).toEqual(['a', 'b']);
  });

  it('stops at the limit', () => {
    expect(addLesson(many(MAX_LESSONS - 1), 'new')).toHaveLength(MAX_LESSONS);
    expect(addLesson(many(MAX_LESSONS), 'new')).not.toContain('new');
  });
});

describe('moveLesson', () => {
  it('moves one place', () => {
    expect(moveLesson(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(moveLesson(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b']);
  });

  it('stays at both ends', () => {
    expect(moveLesson(['a', 'b'], 'a', -1)).toEqual(['a', 'b']);
    expect(moveLesson(['a', 'b'], 'b', 1)).toEqual(['a', 'b']);
  });
});

it('removes one lesson', () => {
  expect(removeLesson(['a', 'b'], 'a')).toEqual(['b']);
});

describe('needsMixHint', () => {
  it('comes with five lessons of one subject', () => {
    expect(needsMixHint(many(4), () => 'math')).toBe(false);
    expect(needsMixHint(many(5), () => 'math')).toBe(true);
  });

  it('stays away when the subjects are mixed', () => {
    expect(needsMixHint(many(5), (id) => (id === 'lesson-2' ? 'english' : 'math'))).toBe(false);
  });
});
