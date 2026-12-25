import type { SceneDraft } from '@dreamylearn/lesson-schema';
import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  PREVIEW_LESSON_MESSAGE,
  PREVIEW_SCENE_MESSAGE,
  type PreviewState,
  readPreviewMessage,
} from './use-preview-lesson';
import { useKeptPictureUrls } from './use-preview-scene';

const STUDIO = { origin: 'https://admin.example.test', source: { name: 'admin' } };
const draft = buildSceneDraft();
const bird = new Blob(['bird']);

type Extra = {
  from?: { origin: string; source: unknown };
  at?: number;
  last?: PreviewState | null;
};

function read(data: object, { from = STUDIO, at = 1, last }: Extra = {}): PreviewState | null {
  const event = new MessageEvent('message', { origin: from.origin, data });
  Object.defineProperty(event, 'source', { value: from.source });
  Object.defineProperty(event, 'timeStamp', { value: at });
  return readPreviewMessage(event, STUDIO, last ?? undefined);
}

const message = (extra: object = {}) => ({ type: PREVIEW_SCENE_MESSAGE, scene: draft, ...extra });

describe('a scene from the Studio', () => {
  it('is shown, also without a background', () => {
    expect(read(message({ language: 'vi' }))).toMatchObject({
      status: 'scene',
      scene: draft,
      moment: 'thinking',
      language: 'vi',
    });
    expect(read(message({ scene: buildSceneDraft({ background: undefined }) }))?.status).toBe(
      'scene',
    );
  });

  it('is ignored from another address or window', () => {
    expect(
      read(message(), { from: { ...STUDIO, origin: 'https://evil.example.test' } }),
    ).toBeNull();
    expect(read(message(), { from: { ...STUDIO, source: {} } })).toBeNull();
  });

  it('is ignored when it is broken, so the last one stays', () => {
    const broken: unknown[] = [undefined, {}, { ...draft, cheer: { kind: 'fireworks' } }];
    for (const scene of broken) expect(read(message({ scene }))).toBeNull();
  });

  it('keeps an equal outfit, so Nunu is not dressed again while a friend moves', () => {
    const sceneOf = (state: PreviewState | null) =>
      state?.status === 'scene' ? state.scene : null;
    const first = read(message({ scene: structuredClone(draft) }));
    const moved = { ...structuredClone(draft), friends: [] };
    const second = read(message({ scene: moved }), { last: first });
    expect(sceneOf(second)?.friends).toEqual([]);
    expect(sceneOf(second)?.outfit).toBe(sceneOf(first)?.outfit);
    const redressed = { ...draft, outfit: { ...draft.outfit, head: 'straw-hat' } };
    expect(sceneOf(read(message({ scene: redressed }), { last: second }))?.outfit.head).toBe(
      'straw-hat',
    );
  });

  it('keeps pictures for later messages and takes only files', () => {
    const first = read(message({ pictures: { 'bird.webp': bird, 'x.webp': 'https://x.example' } }));
    expect(first).toMatchObject({ pictures: { 'bird.webp': bird } });
    const fish = new Blob(['fish']);
    const pictures = { 'fish.webp': fish, 'bird.webp': new Blob(['other']) };
    const second = read(message({ pictures }), { last: first });
    expect(second?.status === 'scene' && second.pictures).toEqual({
      'bird.webp': bird,
      'fish.webp': fish,
    });
    expect(second?.status === 'scene' && second.pictures['bird.webp']).toBe(bird);
  });

  it('refuses a very large picture and stops at sixty', () => {
    const large = new Blob([new Uint8Array(1024 * 1024 + 1)]);
    expect(read(message({ pictures: { 'large.webp': large } }))).toMatchObject({ pictures: {} });
    const many = Object.fromEntries(Array.from({ length: 70 }, (_, i) => [`p${i}.webp`, bird]));
    const state = read(message({ pictures: many }));
    expect(state?.status === 'scene' && Object.keys(state.pictures)).toHaveLength(60);
  });

  it('cheers again only when the message names the moment', () => {
    const first = read(message({ moment: 'right' }), { at: 10 });
    const moved = read(message(), { at: 20, last: first });
    const again = read(message({ moment: 'right' }), { at: 30, last: moved });
    expect(first).toMatchObject({ moment: 'right', momentAt: 10 });
    expect(moved).toMatchObject({ moment: 'right', momentAt: 10, receivedAt: 20 });
    expect(again).toMatchObject({ moment: 'right', momentAt: 30 });
    expect(read(message({ moment: 'boom' }))).toMatchObject({ moment: 'thinking' });
  });

  it('can come along with a lesson; a broken one does not stop the lesson', () => {
    const lesson = { type: PREVIEW_LESSON_MESSAGE, content: buildLessonPack() };
    expect(read({ ...lesson, scene: draft })).toMatchObject({ status: 'ready', scene: draft });
    const withBroken = read({ ...lesson, scene: { background: 'x' } });
    expect(withBroken?.status).toBe('ready');
    expect((withBroken as { scene?: SceneDraft }).scene).toBeUndefined();
  });
});

describe('useKeptPictureUrls', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('keeps an address when more pictures arrive, and releases all at the end', () => {
    const createObjectURL = vi.fn(() => `blob:${createObjectURL.mock.calls.length}`);
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const { result, rerender, unmount } = renderHook((pictures) => useKeptPictureUrls(pictures), {
      initialProps: { 'bird.webp': bird } as Record<string, Blob>,
    });
    expect(result.current).toEqual({ 'bird.webp': 'blob:1' });
    rerender({ 'bird.webp': bird, 'fish.webp': bird });
    expect(result.current).toEqual({ 'bird.webp': 'blob:1', 'fish.webp': 'blob:2' });
    expect(revokeObjectURL).not.toHaveBeenCalled();
    unmount();
    expect(revokeObjectURL.mock.calls.flat()).toEqual(['blob:1', 'blob:2']);
  });
});
