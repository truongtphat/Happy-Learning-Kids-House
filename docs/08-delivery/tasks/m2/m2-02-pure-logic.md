---
category: delivery
title: "M2-02 Pure logic: scoring, voice resolver, text helpers"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/audio-and-voices.md
  - 03-content/bilingual-model.md
id: M2-02
milestone: M2
feature: M2-FA
type: build
wave: 1
depends_on: []
model: haiku
owns: [apps/kids/src/features/lesson-player/scoring.ts, apps/kids/src/features/lesson-player/scoring.test.ts, apps/kids/src/features/audio/voice-resolver.ts, apps/kids/src/features/audio/voice-resolver.test.ts, apps/kids/src/shared/i18n/localize.ts, apps/kids/src/shared/i18n/localize.test.ts]
---

# M2-02 Pure logic: scoring, voice resolver, text helpers

## Goal
Small, fully tested pure functions the lesson player builds on: stars for a finished lesson, which audio file to play (voice fallback), which language the target content uses, and turning `{ en, vi }` text into a string. No React and no I/O in this card.

## Files
| File | Purpose |
|---|---|
| `apps/kids/src/features/lesson-player/scoring.ts` + `.test.ts` | `scoreLesson` |
| `apps/kids/src/features/audio/voice-resolver.ts` + `.test.ts` | `resolveAudio`, `contentLanguage` |
| `apps/kids/src/shared/i18n/localize.ts` + `.test.ts` | `localize` |

Use **type-only** imports from `../../shared/i18n/i18n` (`import type { Language } ...`) so the pure modules don't start i18next. This card runs in parallel with M2-01, so it uses small **structural** types instead of importing from `@dreamylearn/lesson-schema` (the schema's types fit them).

## Steps
1. **`scoring.ts`** (rule from the [decision log](../../../06-decisions/decision-log.md), 2026-12-17 "Stars"):
```ts
export type ActivityOutcome = { activityId: string; attempts: number; skipped?: boolean };
export type LessonRewards = { stars: number; xp: number };
export type LessonScore = { stars: number; xp: number; firstTryCount: number };

const THREE_STAR_RATIO = 0.8;
const TWO_STAR_RATIO = 0.5;

/** Finishing always earns at least one star; retries never take stars away beyond the ratio. */
export function scoreLesson(outcomes: ActivityOutcome[], rewards: LessonRewards): LessonScore {
  const scored = outcomes.filter((outcome) => !outcome.skipped);
  if (scored.length === 0) return { stars: rewards.stars, xp: rewards.xp, firstTryCount: 0 };
  const firstTryCount = scored.filter((outcome) => outcome.attempts === 1).length;
  const ratio = firstTryCount / scored.length;
  const earned = ratio >= THREE_STAR_RATIO ? 3 : ratio >= TWO_STAR_RATIO ? 2 : 1;
  return { stars: Math.min(earned, rewards.stars), xp: rewards.xp, firstTryCount };
}
```
2. **`voice-resolver.ts`** (fallback order from [audio & voices](../../../03-content/audio-and-voices.md): chosen voice → another voice with the same accent → any voice → none, which means text only):
```ts
import type { Language } from '../../shared/i18n/i18n';

/** Same shape as the schema's AudioSlot: language → voice id → file name. */
export type AudioFiles = Partial<Record<Language, Record<string, string>>>;
export type VoiceInfo = { id: string; language: Language; accent: string };
export type ResolvedAudio = { file: string; voiceId: string };

export function resolveAudio(
  slot: AudioFiles | undefined,
  language: Language,
  preferredVoiceId: string | undefined,
  voices: VoiceInfo[],
): ResolvedAudio | null {
  const files = slot?.[language];
  if (!files) return null;
  const available = Object.keys(files);
  const pick = (voiceId: string | undefined): ResolvedAudio | null => {
    const file = voiceId ? files[voiceId] : undefined;
    return voiceId && file ? { file, voiceId } : null;
  };
  const preferred = pick(preferredVoiceId);
  if (preferred) return preferred;
  const accent = voices.find((voice) => voice.id === preferredVoiceId)?.accent;
  const sameAccent = accent
    ? available.find((id) => voices.find((voice) => voice.id === id)?.accent === accent)
    : undefined;
  return pick(sameAccent) ?? pick(available[0]);
}

/** Language Island teaches English, so its target content is always English (bilingual model). */
export function contentLanguage(island: string, uiLanguage: Language): Language {
  return island === 'language' ? 'en' : uiLanguage;
}
```
3. **`localize.ts`**
```ts
import type { Language } from './i18n';

/** Same shape as the schema's LocalizedText and ItemLabel. */
export type TranslatableText = string | { en: string; vi?: string };

/** Plain strings are target content and never translated; { en, vi } falls back to English. */
export function localize(text: TranslatableText | undefined, language: Language): string {
  if (text === undefined) return '';
  if (typeof text === 'string') return text;
  return text[language] ?? text.en;
}
```

## Tests to write (don't run; gate M2-TA runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `scoring.test.ts` | `all first tries earn three stars` | 4 outcomes with `attempts: 1`, rewards `{stars:3,xp:20}` → `{ stars: 3, xp: 20, firstTryCount: 4 }` |
| | `half first tries earn two stars` | 2 of 4 first try → `stars: 2` |
| | `finishing always earns one star` | all `attempts: 3` → `stars: 1` |
| | `stars are capped by the pack` | all first try, rewards `stars: 2` → `stars: 2` |
| | `skipped activities do not count` | 1 first try + 1 skipped → `stars: 3`, `firstTryCount: 1` |
| | `only skipped activities give the pack stars` | 2 skipped → `stars` = rewards.stars |
| `voice-resolver.test.ts` | `uses the chosen voice` | slot en `{ 'voice-emma-gb': 'e.webm', 'voice-jack-us': 'j.webm' }`, preferred `voice-jack-us` → `{ file: 'j.webm', voiceId: 'voice-jack-us' }` |
| | `falls back to a voice with the same accent` | preferred `voice-amy-gb` (accent `en-GB`, not in slot), slot has `voice-jack-us` first then `voice-emma-gb` → Emma |
| | `falls back to any voice` | preferred unknown → the first voice in the slot |
| | `returns null when the language has no audio` | slot has only `en`, language `vi` → `null` |
| | `returns null without a slot` | `undefined` slot → `null` |
| | `language island content is English` | `contentLanguage('language', 'vi')` → `'en'`; `contentLanguage('math', 'vi')` → `'vi'` |
| `localize.test.ts` | `keeps plain text as is` | `localize('B', 'vi')` → `'B'` |
| | `picks the language` | `localize({ en: 'cat', vi: 'con mèo' }, 'vi')` → `'con mèo'` |
| | `falls back to English` | `localize({ en: 'cat' }, 'vi')` → `'cat'` |
| | `empty for undefined` | `localize(undefined, 'en')` → `''` |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Playing audio (M2-04), the voice catalog and voice settings (M2-04 / M3), React hooks.

## Report (filled in by the sub-agent)
- **Summary:** Added the three pure modules (`scoreLesson`, `resolveAudio` + `contentLanguage`, `localize`) with their test files exactly as the card specifies. No React, no I/O.
- **Files changed:** `apps/kids/src/features/lesson-player/scoring.ts`, `scoring.test.ts`; `apps/kids/src/features/audio/voice-resolver.ts`, `voice-resolver.test.ts`; `apps/kids/src/shared/i18n/localize.ts`, `localize.test.ts`. Card update: this file (Report section).
- **Static checks + results:**
  - `pnpm --filter kids typecheck`: exit 0
  - `pnpm lint`: exit 0 (after `eslint --fix` on the three new test files: import order only)
  - `pnpm format:check`: exit 0 (after `prettier --write` on the two new test files: formatting only)
- **Deviations from the card:** The test files were not run, as the card requires. The fixers changed only files inside `owns`. The test files' imports and line wrapping differ from the card text, but the test names and assertions are unchanged.
- **Notes for the next agent:** `pnpm install` was needed in this worktree before the checks could run. `resolveAudio` picks the same-accent fallback by looking up the preferred voice's accent in `voices`, so the preferred voice must be included in the voice list for the accent fallback to work.
