import type { SceneDraft } from '@dreamylearn/lesson-schema';
import { buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OPEN_LIMIT_MS, useSceneFrame } from './use-scene-frame';

const KIDS = 'https://kids.example.test';
const scene = buildSceneDraft();
const rect = { x: 1, y: 2, width: 3, height: 4 };
const LAYOUT = { playArea: rect, card: rect, nunu: rect };
const postMessage = vi.fn();
const contentWindow = { postMessage };
const frameRef = { current: { contentWindow } as unknown as HTMLIFrameElement };
const loadPictures = vi.fn(async (content: unknown) =>
  Object.fromEntries(
    ((content as SceneDraft).friends ?? []).map(({ image }) => [image, new Blob([image])]),
  ),
);
const wait = (ms = 50) => act(() => vi.advanceTimersByTimeAsync(ms));
const sent = () => postMessage.mock.calls.map(([message]) => message);

function receive(data: unknown, origin = KIDS, source: unknown = contentWindow) {
  const event = new MessageEvent('message', { origin, data });
  Object.defineProperty(event, 'source', { value: source });
  act(() => void window.dispatchEvent(event));
}

function setup() {
  return renderHook(
    (props: { scene: SceneDraft }) =>
      useSceneFrame({ kidsOrigin: KIDS, frameRef, language: 'en', loadPictures, ...props }),
    { initialProps: { scene } },
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('useSceneFrame', () => {
  it('sends the scene to the kids address, but only after its page is ready', async () => {
    setup();
    await wait();
    receive({ type: 'preview-ready' }, 'https://evil.example.test');
    receive({ type: 'preview-ready' }, KIDS, window);
    await wait();
    expect(postMessage).not.toHaveBeenCalled();

    receive({ type: 'preview-ready' });
    await wait();
    expect(sent()[0]).toEqual({ type: 'preview-scene', scene, moment: 'thinking', language: 'en' });
    expect(postMessage.mock.calls.every(([, origin]) => origin === KIDS)).toBe(true);
  });

  it('sends each picture once, and all again after a reload', async () => {
    const { rerender } = setup();
    const picturesSent = () => sent().flatMap(({ pictures }) => Object.keys(pictures ?? {}));
    receive({ type: 'preview-ready' });
    await wait();
    const [bird] = scene.friends;
    rerender({ scene: { ...scene, friends: [bird!, { ...bird!, id: 'f2', image: 'fox.webp' }] } });
    await wait();
    expect(picturesSent()).toEqual(['bird.webp', 'fox.webp']);

    receive({ type: 'preview-ready' });
    await wait();
    expect(picturesSent().slice(2)).toEqual(['bird.webp', 'fox.webp']);
  });

  it('sends only the last of many quick changes, without a moment', async () => {
    const { rerender } = setup();
    receive({ type: 'preview-ready' });
    await wait();
    postMessage.mockClear();
    const [bird] = scene.friends;
    const turned = (turn: number) => ({ ...scene, friends: [{ ...bird!, turn }] });
    for (const turn of [1, 2, 3]) rerender({ scene: turned(turn) });
    await wait();
    expect(sent()).toEqual([{ type: 'preview-scene', scene: turned(3) }]);
  });

  it('plays a moment, and keeps it after a reload', async () => {
    const { result } = setup();
    receive({ type: 'preview-ready' });
    await wait();
    act(() => result.current.play('right'));
    expect(sent().at(-1)).toMatchObject({ moment: 'right' });
    postMessage.mockClear();
    receive({ type: 'preview-ready' });
    expect(sent()[0]).toMatchObject({ moment: 'right' });
  });

  it('takes the layout only when it is complete', () => {
    const { result } = setup();
    receive({ type: 'preview-layout', ...LAYOUT });
    expect(result.current.layout).toEqual(LAYOUT);
    receive({ type: 'preview-layout', ...LAYOUT, card: { x: 'wide' } });
    expect(result.current.layout).toBeUndefined();
  });

  it('gives up after 15 seconds, and can try again', async () => {
    const { result } = setup();
    await wait(OPEN_LIMIT_MS);
    expect(result.current.hasFailed).toBe(true);
    act(() => result.current.tryAgain());
    expect(result.current).toMatchObject({ hasFailed: false, attempt: 1 });
    await wait(OPEN_LIMIT_MS);
    expect(result.current.hasFailed).toBe(true);
  });
});
