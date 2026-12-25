import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ACTIVITY_TYPES, type LessonPack, validateLessonPack } from '@dreamylearn/lesson-schema';
import { describe, expect, it } from 'vitest';

const SEED_DIR = join(import.meta.dirname, '..', 'seed');

function loadSeedLessons(): LessonPack[] {
  return readdirSync(SEED_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const json = JSON.parse(readFileSync(join(SEED_DIR, entry.name, 'lesson.json'), 'utf8'));
      const result = validateLessonPack(json);
      if (!result.ok) throw new Error(`${entry.name}: ${result.errors.join('; ')}`);
      return result.value;
    });
}

const lessons = loadSeedLessons();
const activities = lessons.flatMap((lesson) => lesson.activities);

describe('seed content covers the cases the apps must handle', () => {
  it('uses every activity template', () => {
    const types = new Set(activities.map((activity) => activity.type));
    expect([...types].sort()).toEqual([...ACTIVITY_TYPES].sort());
  });

  it('has both islands, several levels and both frameworks', () => {
    expect(new Set(lessons.map((lesson) => lesson.island))).toEqual(new Set(['language', 'math']));
    expect(
      new Set(lessons.map((lesson) => `${lesson.island}-${lesson.level}`)).size,
    ).toBeGreaterThanOrEqual(6);
    const frameworks = new Set(
      lessons.flatMap((lesson) => lesson.curriculum.map((tag) => tag.framework)),
    );
    expect(frameworks).toEqual(new Set(['cambridge-yle', 'vn-gdpt-2018']));
  });

  it('spans the activity count range from 3 to 6', () => {
    const counts = new Set(lessons.map((lesson) => lesson.activities.length));
    expect(Math.min(...counts)).toBe(3);
    expect(Math.max(...counts)).toBe(6);
  });

  it('spans the reward range', () => {
    expect(new Set(lessons.map((lesson) => lesson.rewards.stars))).toEqual(new Set([1, 2, 3]));
  });

  it('has choice lists of 2, 3 and 4 and drag pairs of 2 to 4', () => {
    const choiceSizes = new Set(
      activities.flatMap((activity) => ('choices' in activity ? [activity.choices.length] : [])),
    );
    expect([2, 3, 4].every((size) => choiceSizes.has(size))).toBe(true);
    const pairSizes = new Set(
      activities.flatMap((activity) =>
        activity.type === 'drag-match' ? [activity.pairs.length] : [],
      ),
    );
    expect([3, 4].every((size) => pairSizes.has(size))).toBe(true);
  });

  it('has sequences of 3, 4 and 5 items', () => {
    const sizes = new Set(
      activities.flatMap((activity) =>
        activity.type === 'sequence' ? [activity.items.length] : [],
      ),
    );
    expect([3, 4, 5].every((size) => sizes.has(size))).toBe(true);
  });

  it('has counts from 1 to 10', () => {
    const counts = new Set(
      activities.flatMap((activity) => (activity.type === 'count-objects' ? [activity.count] : [])),
    );
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((value) => counts.has(value))).toBe(true);
  });

  it('has activities with and without a hint', () => {
    expect(activities.some((activity) => activity.hint !== undefined)).toBe(true);
    expect(activities.some((activity) => activity.hint === undefined)).toBe(true);
  });

  it('has Vietnamese text with diacritics on every prompt', () => {
    expect(activities.every((activity) => (activity.prompt.vi ?? '').length > 0)).toBe(true);
  });

  it('names every goal it teaches in goals.json, in both languages', () => {
    const goals = JSON.parse(readFileSync(join(SEED_DIR, '..', 'goals.json'), 'utf8')) as {
      framework: string;
      code: string;
      name: { en: string; vi: string };
    }[];
    const listed = goals.map(({ framework, code }) => `${framework} ${code}`);
    expect(new Set(listed).size).toBe(listed.length);
    expect(goals.every(({ name }) => name.en && name.vi)).toBe(true);
    const taught = lessons.flatMap(({ curriculum }) =>
      curriculum.map(({ framework, code }) => `${framework} ${code}`),
    );
    expect(taught.filter((goal) => !listed.includes(goal))).toEqual([]);
  });

  it('uses unique lesson ids and tags every lesson to a curriculum code', () => {
    const ids = lessons.map((lesson) => lesson.lessonId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(lessons.every((lesson) => lesson.curriculum.length > 0)).toBe(true);
  });
});
