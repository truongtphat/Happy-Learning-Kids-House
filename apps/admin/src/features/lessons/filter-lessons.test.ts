import { describe, expect, it } from 'vitest';

import { filterByStatus, groupByLevel, searchLessons, toStatusFilter } from './filter-lessons';
import { lessonListItem } from './lesson-list-item.fixture';

const counting = lessonListItem({ id: 'counting' });
const letters = lessonListItem({
  id: 'letters',
  levelId: 'level-2',
  title: { en: 'First letters', vi: 'Chữ cái đầu tiên' },
  latestStatus: 'draft',
});
const lessons = [counting, letters];
const ids = (found: { id: string }[]) => found.map((lesson) => lesson.id);

describe('searchLessons', () => {
  it.each([
    ['COUNT', ['counting']],
    ['Đếm', ['counting']],
    ['dem den', ['counting']],
    ['chu cai', ['letters']],
    ['ten counting', ['counting']],
    ['  ', ['counting', 'letters']],
    ['zebra', []],
  ])('finds "%s" in both languages', (query, expected) => {
    expect(ids(searchLessons(lessons, query))).toEqual(expected);
  });
});

describe('filterByStatus', () => {
  it('counts each status and keeps everything for "all"', () => {
    expect(filterByStatus(lessons, 'all')).toHaveLength(2);
    expect(ids(filterByStatus(lessons, 'draft'))).toEqual(['letters']);
    expect(filterByStatus(lessons, 'published')).toEqual([]);
  });

  it('treats an unknown status in the address as "all"', () => {
    expect(toStatusFilter('nonsense')).toBe('all');
    expect(toStatusFilter('draft')).toBe('draft');
  });
});

describe('groupByLevel', () => {
  it('keeps the order of levels and lessons', () => {
    const second = lessonListItem({ id: 'second' });
    const groups = groupByLevel([counting, letters, second]);
    expect(groups.map((group) => ids(group.lessons))).toEqual([
      ['counting', 'second'],
      ['letters'],
    ]);
  });
});
