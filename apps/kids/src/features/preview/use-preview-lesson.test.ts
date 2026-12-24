import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePictureUrls } from './use-picture-urls';
import {
  PREVIEW_COLORING_MESSAGE,
  PREVIEW_LESSON_MESSAGE,
  PREVIEW_READY_MESSAGE,
  readPreviewMessage,
  usePreviewLesson,
} from './use-preview-lesson';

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
    expect(readPreviewMessage(event, trusted)).toMatchObject({ status: 'ready', pack, startAt: 0 });
  });

  it('reads the language, the activity to start with and the pictures', () => {
    const picture = new Blob(['x'], { type: 'image/webp' });
    const activities = [SAMPLE_ACTIVITIES['tap-choice'], SAMPLE_ACTIVITIES.sequence];
    const event = messageFrom(ADMIN_ORIGIN, ADMIN_WINDOW, {
      type: PREVIEW_LESSON_MESSAGE,
      content: buildLessonPack({ activities }),
      language: 'vi',
      activityId: SAMPLE_ACTIVITIES.sequence.id,
      pictures: { 'cat.webp': picture, 'dog.webp': 'https://elsewhere.example/dog.webp' },
    });
    expect(readPreviewMessage(event, trusted)).toMatchObject({
      startAt: 1,
      language: 'vi',
      pictures: { 'cat.webp': picture },
    });
    const state = readPreviewMessage(event, trusted);
    if (state?.status === 'ready') expect(Object.keys(state.pictures)).toEqual(['cat.webp']);
  });

  it('falls back when the language or activity is unknown', () => {
    const event = messageFrom(ADMIN_ORIGIN, ADMIN_WINDOW, {
      type: PREVIEW_LESSON_MESSAGE,
      content: buildLessonPack(),
      language: 'fr',
      activityId: 'gone',
    });
    expect(readPreviewMessage(event, trusted)).toMatchObject({ startAt: 0, language: undefined });
  });
});

describe('readPreviewMessage for a coloring picture', () => {
  const coloring = {
    type: PREVIEW_COLORING_MESSAGE,
    name: { en: 'Fish', vi: 'Cá' },
    lines: new Blob(['lines'], { type: 'image/webp' }),
    boxes: [{ id: 'bright', name: { en: 'Bright', vi: 'Rực rỡ' }, colors: ['#d8433b'] }],
    sizes: [12, 48],
    language: 'vi',
  };

  it('opens the desk with the picture and the crayons', () => {
    const state = readPreviewMessage(messageFrom(ADMIN_ORIGIN, ADMIN_WINDOW, coloring), trusted);
    expect(state).toMatchObject({
      status: 'coloring',
      language: 'vi',
      desk: {
        corner: { boxes: coloring.boxes, sizes: [12, 48] },
        drawing: { name: coloring.name, lines: coloring.lines },
      },
    });
  });

  it('accepts a picture without a name, and refuses a wrong color or an address', () => {
    const read = (change: object) =>
      readPreviewMessage(
        messageFrom(ADMIN_ORIGIN, ADMIN_WINDOW, { ...coloring, ...change }),
        trusted,
      );
    expect(read({ name: { en: 'Fish', vi: '' } })).toMatchObject({
      status: 'coloring',
      desk: { drawing: { name: null } },
    });
    expect(read({ lines: 'https://elsewhere.example/a.webp' })?.status).toBe('invalid');
    expect(read({ lines: new Blob(['x'.repeat(101 * 1024)]) })?.status).toBe('invalid');
    expect(read({ boxes: [{ ...coloring.boxes[0], colors: ['url(x)'] }] })?.status).toBe('invalid');
  });

  it("listens only to the Studio's address and window", () => {
    const elsewhere = messageFrom('https://evil.example.test', ADMIN_WINDOW, coloring);
    expect(readPreviewMessage(elsewhere, trusted)).toBeNull();
    expect(readPreviewMessage(messageFrom(ADMIN_ORIGIN, {}, coloring), trusted)).toBeNull();
  });
});

describe('usePreviewLesson', () => {
  const parent = { postMessage: vi.fn() };

  beforeEach(() => {
    vi.stubEnv('VITE_ADMIN_ORIGIN', ADMIN_ORIGIN);
    vi.spyOn(window, 'parent', 'get').mockReturnValue(parent as never);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('tells the window that contains it that it is ready, and accepts its lesson', () => {
    const { result } = renderHook(() => usePreviewLesson());
    expect(parent.postMessage).toHaveBeenCalledWith({ type: PREVIEW_READY_MESSAGE }, ADMIN_ORIGIN);

    const message = { type: PREVIEW_LESSON_MESSAGE, content: buildLessonPack() };
    act(() => void window.dispatchEvent(messageFrom(ADMIN_ORIGIN, { name: 'other' }, message)));
    expect(result.current.status).toBe('waiting');
    act(() => void window.dispatchEvent(messageFrom(ADMIN_ORIGIN, parent, message)));
    expect(result.current.status).toBe('ready');
  });
});

describe('usePictureUrls', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('gives every picture an address and releases it afterwards', () => {
    const createObjectURL = vi.fn(() => `blob:${createObjectURL.mock.calls.length}`);
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const first = { 'cat.webp': new Blob(['cat']) };
    const second = { 'dog.webp': new Blob(['dog']) };

    const { result, rerender, unmount } = renderHook((pictures) => usePictureUrls(pictures), {
      initialProps: first as Record<string, Blob>,
    });
    expect(result.current).toEqual({ 'cat.webp': 'blob:1' });

    rerender(second);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:1');
    expect(result.current).toEqual({ 'dog.webp': 'blob:2' });

    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:2');
  });
});
