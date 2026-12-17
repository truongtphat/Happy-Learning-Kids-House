import { useCallback, useEffect, useRef, useState } from 'react';

import type { Language } from '../../shared/i18n/i18n';
import { preferredVoice, VOICES } from './voice-catalog';
import { type AudioFiles, resolveAudio } from './voice-resolver';

/** Resolves true once sound plays; false when there is no audio or it can't play (show text then). */
export type PlayAudio = (slot: AudioFiles | undefined, language: Language) => Promise<boolean>;

const createBrowserAudio = () => new Audio();

/** `assetUrl` must be stable (useCallback) or `play` changes every render. */
export function useAudio(
  assetUrl: (file: string) => string,
  createAudio: () => HTMLAudioElement = createBrowserAudio,
): { play: PlayAudio; stop: () => void; playing: boolean } {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    setPlaying(false);
  }, []);

  const play = useCallback<PlayAudio>(
    (slot, language) => {
      const resolved = resolveAudio(slot, language, preferredVoice(language), VOICES);
      if (!resolved) return Promise.resolve(false);
      audioRef.current ??= createAudio();
      const audio = audioRef.current;
      audio.pause();
      return new Promise<boolean>((resolve) => {
        audio.onplaying = () => {
          setPlaying(true);
          resolve(true);
        };
        audio.onended = () => setPlaying(false);
        audio.onerror = () => {
          setPlaying(false);
          resolve(false);
        };
        audio.src = assetUrl(resolved.file);
        audio.play().catch(() => {
          setPlaying(false);
          resolve(false); // autoplay blocked or no decoder
        });
      });
    },
    [assetUrl, createAudio],
  );

  useEffect(() => () => audioRef.current?.pause(), []);

  return { play, stop, playing };
}
