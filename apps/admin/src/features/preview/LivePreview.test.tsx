import type { SceneDraft } from '@dreamylearn/lesson-schema';
import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LivePreview, PREVIEW_DELAY_MS } from './LivePreview';

const KIDS_ORIGIN = 'https://kids.example.test';
const loadPictures = vi.fn(async () => ({ 'cat.webp': new Blob(['cat']) }));

function preview(content: unknown, activityId?: string, scene?: SceneDraft) {
  return (
    <LivePreview
      kidsOrigin={KIDS_ORIGIN}
      content={content}
      activityId={activityId}
      scene={scene}
      loadPictures={loadPictures}
    />
  );
}

function spyOnFrame() {
  const frame = screen.getByTitle<HTMLIFrameElement>('Live preview');
  return vi.spyOn(frame.contentWindow!, 'postMessage').mockImplementation(() => undefined);
}

function reportReady(origin = KIDS_ORIGIN, source?: unknown) {
  const frame = screen.getByTitle<HTMLIFrameElement>('Live preview');
  const event = new MessageEvent('message', { origin, data: { type: 'preview-ready' } });
  Object.defineProperty(event, 'source', { value: source ?? frame.contentWindow });
  act(() => void window.dispatchEvent(event));
}

const pause = () => act(() => vi.advanceTimersByTimeAsync(PREVIEW_DELAY_MS));

describe('LivePreview', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('shows the kids app in a restricted frame', () => {
    render(preview(buildLessonPack()));
    const frame = screen.getByTitle('Live preview');
    expect(frame).toHaveAttribute('src', `${KIDS_ORIGIN}/preview`);
    expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin');
  });

  it('sends the lesson to the kids address only, once the frame is ready', async () => {
    const lesson = buildLessonPack();
    render(preview(lesson, 'a1'));
    const post = spyOnFrame();
    await pause();
    reportReady('https://evil.example.test');
    reportReady(KIDS_ORIGIN, window);
    await pause();
    expect(post).not.toHaveBeenCalled();

    reportReady();
    await pause();
    expect(post).toHaveBeenCalledExactlyOnceWith(
      {
        type: 'preview-lesson',
        content: lesson,
        language: 'en',
        activityId: 'a1',
        pictures: { 'cat.webp': expect.any(Blob) },
      },
      KIDS_ORIGIN,
    );
  });

  it('sends the scene along as soon as it is known', async () => {
    const lesson = buildLessonPack();
    const scene = buildSceneDraft();
    const { rerender } = render(preview(lesson));
    const post = spyOnFrame();
    reportReady();
    await pause();
    rerender(preview(lesson, undefined, scene));
    await pause();
    expect(post).toHaveBeenLastCalledWith(expect.objectContaining({ scene }), KIDS_ORIGIN);
    expect(loadPictures).toHaveBeenLastCalledWith([lesson, scene]);
  });

  it('keeps the last good lesson while the draft has schema problems', async () => {
    const lesson = buildLessonPack();
    const { rerender } = render(preview(lesson));
    const post = spyOnFrame();
    reportReady();
    await pause();

    rerender(preview({ ...lesson, activities: [] }));
    fireEvent.click(screen.getByRole('button', { name: 'VI' }));
    await pause();

    expect(post).toHaveBeenLastCalledWith(
      expect.objectContaining({ content: lesson, language: 'vi' }),
      KIDS_ORIGIN,
    );
  });

  it('waits for a pause in typing, and plays again on request', async () => {
    const { rerender } = render(preview(buildLessonPack()));
    const post = spyOnFrame();
    reportReady();
    await pause();
    post.mockClear();

    for (const en of ['C', 'Ca', 'Cat']) rerender(preview(buildLessonPack({ objective: { en } })));
    await pause();
    expect(post).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
    await pause();
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('says so when the kids app does not answer', async () => {
    render(preview(buildLessonPack()));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(screen.getByRole('alert')).toHaveTextContent('The preview could not be opened.');
  });
});
