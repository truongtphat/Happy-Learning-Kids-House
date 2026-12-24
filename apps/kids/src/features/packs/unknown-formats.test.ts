import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import { unknownFormats } from './unknown-formats';

describe('unknownFormats', () => {
  it('names each new type once', () => {
    const { activities } = buildLessonPack();
    const lesson = { activities: [...activities, { type: 'karaoke' }, { type: 'karaoke' }] };
    expect(unknownFormats(lesson)).toEqual(['karaoke']);
  });

  it('is empty for a lesson this app knows, also with another fault', () => {
    const lesson = buildLessonPack();
    expect(unknownFormats(lesson)).toEqual([]);
    expect(unknownFormats({ ...lesson, level: 'x' })).toEqual([]);
  });

  it.each([
    ['nothing', null],
    ['a text', 'broken'],
    ['no activities', { schemaVersion: 1 }],
    ['activities that are no list', { activities: {} }],
    ['activities without a type', { activities: [null, 7, {}, { type: 3 }, { type: '' }] }],
  ])('takes %s for a broken file, not for a new format', (_name, value) => {
    expect(unknownFormats(value)).toEqual([]);
  });
});
