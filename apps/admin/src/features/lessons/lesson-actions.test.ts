import { describe, expect, it } from 'vitest';

import { availableActions, canCreateDraft, canEditContent } from './lesson-actions';

describe('availableActions', () => {
  it.each([
    ['admin', 'draft', false, ['submitForReview']],
    ['author', 'draft', true, ['submitForReview']],
    ['author', 'draft', false, []],
    ['reviewer', 'draft', false, []],
    ['admin', 'in_review', false, ['requestChanges', 'publish']],
    ['reviewer', 'in_review', false, ['requestChanges', 'publish']],
    ['reviewer', 'in_review', true, ['requestChanges']],
    ['author', 'in_review', true, []],
    ['admin', 'published', false, ['archive']],
    ['reviewer', 'published', false, []],
    ['author', 'published', true, []],
    ['admin', 'archived', false, []],
  ] as const)('%s on %s (own: %s) offers %j', (role, status, isAuthor, expected) => {
    expect(availableActions(role, status, isAuthor)).toEqual(expected);
  });

  it('never lets a reviewer publish a version they authored', () => {
    expect(availableActions('reviewer', 'in_review', true)).not.toContain('publish');
  });
});

describe('canCreateDraft', () => {
  it('allows admins and authors only', () => {
    expect(canCreateDraft('admin')).toBe(true);
    expect(canCreateDraft('author')).toBe(true);
    expect(canCreateDraft('reviewer')).toBe(false);
  });
});

describe('canEditContent', () => {
  it('allows editing drafts by an admin or their own author', () => {
    expect(canEditContent('admin', 'draft', false)).toBe(true);
    expect(canEditContent('author', 'draft', true)).toBe(true);
    expect(canEditContent('author', 'draft', false)).toBe(false);
  });

  it('refuses editing once a version left draft, even for admins', () => {
    expect(canEditContent('admin', 'in_review', false)).toBe(false);
    expect(canEditContent('admin', 'published', false)).toBe(false);
  });

  it('refuses reviewers', () => {
    expect(canEditContent('reviewer', 'draft', false)).toBe(false);
  });
});
