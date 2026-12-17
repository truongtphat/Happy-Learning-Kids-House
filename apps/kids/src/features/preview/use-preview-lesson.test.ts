import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import { PREVIEW_LESSON_MESSAGE, readPreviewMessage } from './use-preview-lesson';

const ADMIN_ORIGIN = 'https://admin.example.test';
const ADMIN_WINDOW = { name: 'admin' };

function messageFrom(origin: string, source: unknown, data: unknown): MessageEvent {
  const event = new MessageEvent('message', { origin, data });
  Object.defineProperty(event, 'source', { value: source });
  return event;
}

const trusted = { origin: ADMIN_ORIGIN, source: ADMIN_WINDOW };

describe('readPreviewMessage', () => {
  it('ignores a message from the wrong origin', () => {
    const event = messageFrom('https://evil.example.test', ADMIN_WINDOW, {
      type: PREVIEW_LESSON_MESSAGE,
      content: buildLessonPack(),
    });
    expect(readPreviewMessage(event, trusted)).toBeNull();
  });

  it('ignores a message from a window other than the opener', () => {
    const event = messageFrom(
      ADMIN_ORIGIN,
      { name: 'other' },
      {
        type: PREVIEW_LESSON_MESSAGE,
        content: buildLessonPack(),
      },
    );
    expect(readPreviewMessage(event, trusted)).toBeNull();
  });

  it('returns the validation errors for an invalid lesson', () => {
    const event = messageFrom(ADMIN_ORIGIN, ADMIN_WINDOW, {
      type: PREVIEW_LESSON_MESSAGE,
      content: { lessonId: 'broken' },
    });
    const state = readPreviewMessage(event, trusted);
    expect(state?.status).toBe('invalid');
    if (state?.status === 'invalid') expect(state.errors.length).toBeGreaterThan(0);
  });

  it('accepts a valid lesson from the opener', () => {
    const pack = buildLessonPack();
    const event = messageFrom(ADMIN_ORIGIN, ADMIN_WINDOW, {
      type: PREVIEW_LESSON_MESSAGE,
      content: pack,
    });
    expect(readPreviewMessage(event, trusted)).toEqual({ status: 'ready', pack });
  });
});
