import { validateLessonPack } from '@dreamylearn/lesson-schema';
import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import { ACTIVITY_TYPES, createActivity } from './activity-defaults';

describe('createActivity', () => {
  it.each(ACTIVITY_TYPES)('builds a %s skeleton that passes validateLessonPack', (type) => {
    const pack = buildLessonPack({ activities: [createActivity(type, 'a1')] });

    expect(validateLessonPack(pack)).toEqual({ ok: true, value: pack });
  });
});
