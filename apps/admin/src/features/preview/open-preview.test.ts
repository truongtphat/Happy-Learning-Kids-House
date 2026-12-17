import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { openPreview, PREVIEW_LESSON_MESSAGE, PREVIEW_PATH } from './open-preview';

const KIDS_ORIGIN = 'https://kids.example.test';
const LESSON = { lessonId: 'lang-letters-01', title: 'Letters' };

function fakeWindow() {
  return { postMessage: vi.fn() };
}

function sendMessage(origin: string, source: unknown, data: unknown) {
  const event = new MessageEvent('message', { origin, data });
  Object.defineProperty(event, 'source', { value: source });
  window.dispatchEvent(event);
}

describe('openPreview', () => {
  let previewWindow: ReturnType<typeof fakeWindow>;

  beforeEach(() => {
    previewWindow = fakeWindow();
    vi.stubGlobal(
      'open',
      vi.fn(() => previewWindow),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('opens the preview route on the kids origin', () => {
    openPreview(KIDS_ORIGIN, LESSON);
    expect(window.open).toHaveBeenCalledWith(`${KIDS_ORIGIN}${PREVIEW_PATH}`, '_blank');
  });

  it('posts the content to the kids origin only after preview-ready', () => {
    openPreview(KIDS_ORIGIN, LESSON);
    expect(previewWindow.postMessage).not.toHaveBeenCalled();

    sendMessage(KIDS_ORIGIN, previewWindow, { type: 'preview-ready' });

    expect(previewWindow.postMessage).toHaveBeenCalledWith(
      { type: PREVIEW_LESSON_MESSAGE, content: LESSON },
      KIDS_ORIGIN,
    );
  });

  it('ignores a ready message from another origin or window', () => {
    openPreview(KIDS_ORIGIN, LESSON);
    sendMessage('https://evil.example.test', previewWindow, { type: 'preview-ready' });
    sendMessage(KIDS_ORIGIN, fakeWindow(), { type: 'preview-ready' });
    expect(previewWindow.postMessage).not.toHaveBeenCalled();
  });

  it('does nothing when the kids origin is not configured', () => {
    expect(openPreview('', LESSON)).toBeNull();
    expect(window.open).not.toHaveBeenCalled();
  });
});
