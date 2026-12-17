import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useAudio } from './use-audio';

function fakeAudio(playResult: Promise<void> = Promise.resolve()) {
  const audio = document.createElement('audio');
  audio.play = vi.fn(() => playResult);
  audio.pause = vi.fn();
  return audio;
}

const assetUrl = (file: string) => `/packs/l1/v1/${file}`;

describe('useAudio', () => {
  it('no audio means text', async () => {
    const audio = fakeAudio();
    const createAudio = () => audio;
    const { result } = renderHook(() => useAudio(assetUrl, createAudio));

    await expect(result.current.play(undefined, 'en')).resolves.toBe(false);
    expect(audio.play).not.toHaveBeenCalled();
  });

  it('plays the default voice file', async () => {
    const audio = fakeAudio();
    const createAudio = () => audio;
    const { result } = renderHook(() => useAudio(assetUrl, createAudio));
    const slot = { en: { 'voice-jack-us': 'j.webm', 'voice-emma-gb': 'e.webm' } };

    let played!: Promise<boolean>;
    act(() => {
      played = result.current.play(slot, 'en');
    });
    expect(audio.src).toMatch(/\/packs\/l1\/v1\/e\.webm$/);
    act(() => {
      audio.dispatchEvent(new Event('playing'));
    });
    await expect(played).resolves.toBe(true);
    expect(result.current.playing).toBe(true);
  });

  it('a broken file falls back to text', async () => {
    const audio = fakeAudio();
    const createAudio = () => audio;
    const { result } = renderHook(() => useAudio(assetUrl, createAudio));
    const slot = { en: { 'voice-emma-gb': 'e.webm' } };

    let played!: Promise<boolean>;
    act(() => {
      played = result.current.play(slot, 'en');
    });
    act(() => {
      audio.dispatchEvent(new Event('error'));
    });
    await expect(played).resolves.toBe(false);
    expect(result.current.playing).toBe(false);
  });

  it('a blocked autoplay falls back to text', async () => {
    const audio = fakeAudio(Promise.reject(new Error('NotAllowedError')));
    const createAudio = () => audio;
    const { result } = renderHook(() => useAudio(assetUrl, createAudio));
    const slot = { en: { 'voice-emma-gb': 'e.webm' } };

    await expect(result.current.play(slot, 'en')).resolves.toBe(false);
  });

  it('Vietnamese uses the Vietnamese voice', () => {
    const audio = fakeAudio();
    const createAudio = () => audio;
    const { result } = renderHook(() => useAudio(assetUrl, createAudio));
    const slot = { vi: { 'voice-lan-vi': 'v.webm' } };

    act(() => {
      void result.current.play(slot, 'vi');
    });
    expect(audio.src).toMatch(/v\.webm$/);
  });

  it('stop pauses', () => {
    const audio = fakeAudio();
    const createAudio = () => audio;
    const { result } = renderHook(() => useAudio(assetUrl, createAudio));

    act(() => {
      void result.current.play({ en: { 'voice-emma-gb': 'e.webm' } }, 'en');
    });
    act(() => result.current.stop());
    expect(audio.pause).toHaveBeenCalled();
    expect(result.current.playing).toBe(false);
  });
});
