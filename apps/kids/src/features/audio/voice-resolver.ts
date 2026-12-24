import { type Language, taughtLanguage } from '@dreamylearn/language';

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

/** What is taught stays in its own language: a Tiếng Việt level names it, Language Island is English. */
export function contentLanguage(
  island: string,
  uiLanguage: Language,
  taught: Language | undefined,
): Language {
  return taughtLanguage(island, taught) ?? uiLanguage;
}
