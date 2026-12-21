import { describe, expect, it } from 'vitest';

import { type ArtPrompts, buildPrompt, formatLogLine, selectSlugs } from './art-prompts';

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

describe('formatLogLine', () => {
  it('writesOneJsonLineEndingInNewline', () => {
    const entry = {
      date: '2026-12-21',
      slug: 'cat',
      tool: 'gemini-web',
      prompt: 'Icon of a cat',
      reference: null,
      file: 'cat.webp',
    };
    const line = formatLogLine(entry);
    expect(line.endsWith('\n')).toBe(true);
    expect(JSON.parse(line)).toEqual(entry);
  });
});
