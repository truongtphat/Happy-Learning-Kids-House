import { buildCatalog } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import { findLessons, type LessonGroup, lessonGroups, subjectKeys } from './find-lessons';

const catalog = buildCatalog();
catalog.islands[0]!.levels.push({
  id: 'viet-l1',
  title: { en: 'Letters and marks', vi: 'Chữ cái và dấu thanh' },
  contentLanguage: 'vi',
  lessons: [{ ...catalog.islands[0]!.levels[0]!.lessons[0]!, lessonId: 'viet-letters-01' }],
});
const groups = lessonGroups(catalog);
const idsOf = (found: LessonGroup[]) =>
  found.flatMap(({ lessons }) => lessons.map(({ lessonId }) => lessonId));

it('knows the subjects of the live islands', () => {
  expect(subjectKeys(groups)).toEqual(['island.path.en', 'island.path.vi', 'islands.math']);
});

describe('findLessons', () => {
  it.each(['dem', 'Đếm', 'ĐẾM', ' count '])('finds "Đếm đến 5" with "%s"', (query) => {
    expect(idsOf(findLessons(groups, query))).toEqual(['math-count-01']);
  });

  it('keeps to one subject', () => {
    expect(idsOf(findLessons(groups, '', 'island.path.vi'))).toEqual(['viet-letters-01']);
    expect(findLessons(groups, 'dem', 'island.path.vi')).toEqual([]);
  });

  it('shows everything without a search, and nothing without a match', () => {
    expect(idsOf(findLessons(groups, ''))).toHaveLength(4);
    expect(findLessons(groups, 'dinosaur')).toEqual([]);
  });
});
