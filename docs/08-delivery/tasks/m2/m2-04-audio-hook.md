---
category: delivery
title: "M2-04 Audio player hook with text fallback"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/audio-and-voices.md
id: M2-04
milestone: M2
feature: M2-FB
type: build
wave: 2
depends_on: [M2-02]
model: haiku
owns: [apps/kids/src/features/audio/voice-catalog.ts, apps/kids/src/features/audio/use-audio.ts, apps/kids/src/features/audio/use-audio.test.ts, apps/kids/src/features/audio/index.ts]
---

# M2-04 Audio player hook with text fallback

## Goal
One hook that plays a lesson audio slot in the right voice and tells the caller whether audio actually played, so the UI can show text instead. A missing file, a load error or a browser autoplay block must **never** break a lesson (AGENTS.md audio rule). Voice choice: [audio & voices](../../../03-content/audio-and-voices.md); fallback logic is `resolveAudio` from M2-02.

## Files
| File | Purpose |
|---|---|
| `apps/kids/src/features/audio/voice-catalog.ts` | MVP voices + default voice per language |
| `apps/kids/src/features/audio/use-audio.ts` + `.test.ts` | `useAudio` |
| `apps/kids/src/features/audio/index.ts` | Public API of the audio feature |

## Steps
1. **`voice-catalog.ts`**
```ts
import type { Language } from '../../shared/i18n/i18n';
import type { VoiceInfo } from './voice-resolver';

// MVP catalog (audio & voices doc): one Vietnamese voice, one voice per English accent.
export const VOICES: VoiceInfo[] = [
  { id: 'voice-emma-gb', language: 'en', accent: 'en-GB' },
  { id: 'voice-jack-us', language: 'en', accent: 'en-US' },
  { id: 'voice-lan-vi', language: 'vi', accent: 'vi-VN' },
];

// Until voice settings exist (M3), "Let DreamyLearn choose" means these defaults.
const DEFAULT_VOICE: Record<Language, string> = { en: 'voice-emma-gb', vi: 'voice-lan-vi' };

export function preferredVoice(language: Language): string {
  return DEFAULT_VOICE[language];
}
```
2. **`use-audio.ts`**
```ts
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
```
   If ESLint's `react-hooks` rules complain about the ref cleanup, copy `audioRef.current` into a local variable inside the effect, as the rule suggests.
3. **`index.ts`**: export `useAudio`, `PlayAudio`, `VOICES`, `preferredVoice`, `resolveAudio`, `contentLanguage`, and the types `AudioFiles`, `VoiceInfo`, `ResolvedAudio`.

## Tests to write (don't run; gate M2-TB runs them)
`use-audio.test.ts` uses `renderHook` and `act` from `@testing-library/react`. Make a fake element per test:
```ts
function fakeAudio(playResult: Promise<void> = Promise.resolve()) {
  const audio = document.createElement('audio');
  audio.play = vi.fn(() => playResult);
  audio.pause = vi.fn();
  return audio;
}
```
and pass a `createAudio` and an `assetUrl` that are created once per test (outside the `renderHook` callback), `(file) => `/packs/l1/v1/${file}`` as `assetUrl`.
| Test name | Asserts |
|---|---|
| `no audio means text` | `play(undefined, 'en')` resolves `false`; `audio.play` not called |
| `plays the default voice file` | slot `{ en: { 'voice-jack-us': 'j.webm', 'voice-emma-gb': 'e.webm' } }` → `audio.src` ends with `/packs/l1/v1/e.webm`; after `audio.dispatchEvent(new Event('playing'))` the promise resolves `true` and `result.current.playing` is `true` |
| `a broken file falls back to text` | dispatch `new Event('error')` → resolves `false`, `playing` false |
| `a blocked autoplay falls back to text` | `fakeAudio(Promise.reject(new Error('NotAllowedError')))` → resolves `false` |
| `Vietnamese uses the Vietnamese voice` | slot `{ vi: { 'voice-lan-vi': 'v.webm' } }`, `play(slot, 'vi')` → src ends with `v.webm` |
| `stop pauses` | `act(() => result.current.stop())` → `audio.pause` called, `playing` false |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Voice settings UI and "prefer a human voice" (M3), AAC fallback selection (M4), using the hook in the player (M2-24).

## Report (filled in by the sub-agent)
- **Summary:** Added `voice-catalog.ts` (MVP voices, default per language), `use-audio.ts` (`useAudio` hook returning `play`, `stop`, `playing`; falls back to text on missing audio, load error or blocked autoplay) with tests, and the feature `index.ts` public API.
- **Files changed:** `apps/kids/src/features/audio/voice-catalog.ts`, `use-audio.ts`, `use-audio.test.ts`, `index.ts`; this card's Report section.
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0; `pnpm lint` exit 0 (after `eslint --fix` sorted the `index.ts` exports); `pnpm format:check` exit 0. Tests not run (gate M2-TB).
- **Deviations from the card:** none.
- **Notes for the next agent:** The `useEffect` cleanup keeps the card's form (`useEffect(() => () => audioRef.current?.pause(), [])`). Lint accepts it. Capturing the ref value at mount would be wrong because the element is created lazily in `play`.
