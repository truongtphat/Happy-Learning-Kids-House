import { buildCatalog } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import { chooseNextLesson } from './choose-next-lesson';

const catalog = buildCatalog();
const choose = (current: string, completed: string[], island = 'language') =>
  chooseNextLesson(catalog, island, current, (id) => completed.includes(id))?.lessonId;

describe('chooseNextLesson', () => {
  it('picks the first other unfinished lesson', () => {
    expect(choose('lang-letters-01', [])).toBe('lang-letters-02');
    expect(choose('lang-letters-02', [])).toBe('lang-letters-01');
  });

  it('picks the one after this when all are finished', () => {
    const all = ['lang-letters-01', 'lang-letters-02'];
    expect(choose('lang-letters-01', all)).toBe('lang-letters-02');
    expect(choose('lang-letters-02', all)).toBeUndefined();
  });

  it('has none on an unknown island', () => {
    expect(choose('lang-letters-01', [], 'nowhere')).toBeUndefined();
  });
});
