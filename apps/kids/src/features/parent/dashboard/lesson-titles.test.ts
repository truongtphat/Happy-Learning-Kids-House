import type { Catalog } from '@dreamylearn/lesson-schema';
import { describe, expect, it } from 'vitest';

import { lessonTitles } from './lesson-titles';

const CATALOG = {
  islands: [
    {
      id: 'language',
      status: 'live',
      levels: [
        {
          id: 'l1',
          title: { en: 'Letters', vi: 'Chữ cái' },
          lessons: [
            {
              lessonId: 'lang-letters-01',
              version: 1,
              title: { en: 'Letters A to E', vi: 'Chữ A đến E' },
            },
          ],
        },
      ],
    },
  ],
} as unknown as Catalog;

describe('lessonTitles', () => {
  it('usesTheReadersLanguage', () => {
    expect(lessonTitles(CATALOG, 'vi').get('lang-letters-01')).toBe('Chữ A đến E');
    expect(lessonTitles(CATALOG, 'en').get('lang-letters-01')).toBe('Letters A to E');
  });

  it('isEmptyWithoutACatalog', () => {
    expect(lessonTitles(undefined, 'en').size).toBe(0);
  });
});
