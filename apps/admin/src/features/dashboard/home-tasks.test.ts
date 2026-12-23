import { describe, expect, it } from 'vitest';

import { lessonListItem } from '../lessons/lesson-list-item.fixture';
import { coverageByIsland, draftsToFinish, lessonsToReview } from './home-tasks';

const mine = lessonListItem({ id: 'mine', latestAuthorId: 'me' });
const theirs = lessonListItem({ id: 'theirs' });
const ids = (lessons: { id: string }[]) => lessons.map((lesson) => lesson.id);

describe('lessonsToReview', () => {
  it.each(['reviewer', 'admin'])('offers a %s the lessons of other people only', (role) => {
    expect(ids(lessonsToReview([mine, theirs], { role, staffId: 'me' }))).toEqual(['theirs']);
  });

  it('offers an author nothing', () => {
    expect(lessonsToReview([mine, theirs], { role: 'author', staffId: 'me' })).toEqual([]);
  });

  it('skips lessons that are not in review', () => {
    const published = lessonListItem({ latestStatus: 'published' });
    const untouched = lessonListItem({ latestStatus: null, latestVersion: null });
    expect(lessonsToReview([published, untouched], { role: 'admin', staffId: 'me' })).toEqual([]);
  });
});

describe('draftsToFinish', () => {
  const drafts = [mine, theirs].map((lesson) => ({ ...lesson, latestStatus: 'draft' }));

  it.each(['author', 'admin'])('gives an %s their own drafts', (role) => {
    expect(ids(draftsToFinish(drafts, { role, staffId: 'me' }))).toEqual(['mine']);
  });

  it('gives a reviewer none', () => {
    expect(draftsToFinish(drafts, { role: 'reviewer', staffId: 'me' })).toEqual([]);
  });
});

describe('coverageByIsland', () => {
  it('counts live lessons of all lessons per island, in the given order', () => {
    const language = { islandSlug: 'language', islandName: { en: 'Language', vi: 'Ngôn ngữ' } };
    const coverage = coverageByIsland([
      lessonListItem(language),
      lessonListItem({ ...language, currentPublishedVersion: null }),
      lessonListItem(),
    ]);
    expect(coverage.map(({ slug, live, total }) => [slug, live, total])).toEqual([
      ['language', 1, 2],
      ['math', 1, 1],
    ]);
  });
});
