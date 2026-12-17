import type { Language } from './i18n';

/** Same shape as the schema's LocalizedText and ItemLabel. */
export type TranslatableText = string | { en: string; vi?: string };

/** Plain strings are target content and never translated; { en, vi } falls back to English. */
export function localize(text: TranslatableText | undefined, language: Language): string {
  if (text === undefined) return '';
  if (typeof text === 'string') return text;
  return text[language] ?? text.en;
}
