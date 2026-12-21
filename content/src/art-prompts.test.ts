import { describe, expect, it } from 'vitest';

import { type ArtPrompts, buildPrompt, selectSlugs } from './art-prompts';

const prompts: ArtPrompts = {
  style: 'Icon of {subject}, calm colors.',
  subjects: { cat: 'a cat', dog: 'a dog' },
};

describe('buildPrompt', () => {
  it('putsSubjectIntoStyle', () => {
    expect(buildPrompt(prompts, 'cat')).toBe('Icon of a cat, calm colors.');
  });

  it('rejectsUnknownSlug', () => {
    expect(() => buildPrompt(prompts, 'cow')).toThrow('cow');
  });
});

describe('selectSlugs', () => {
  it('returnsEverythingWhenNoneRequested', () => {
    expect(selectSlugs(prompts, [])).toEqual(['cat', 'dog']);
  });

  it('keepsRequestedSlugs', () => {
    expect(selectSlugs(prompts, ['dog'])).toEqual(['dog']);
  });

  it('rejectsUnknownSlugs', () => {
    expect(() => selectSlugs(prompts, ['dog', 'cow'])).toThrow('cow');
  });
});
