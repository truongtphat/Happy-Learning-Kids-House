import { DEFAULT_LANGUAGE, type Language, LANGUAGES } from './languages';

/** English is always there; every other language is optional. */
export type LocalizedText = { en: string } & Partial<Record<Language, string>>;

/** Plain strings are target content, the same in every language. */
export type TranslatableText = string | LocalizedText;

/** Plain strings are never translated; a missing language falls back to English. */
export function localize(text: TranslatableText | undefined, language: Language): string {
  if (text === undefined) return '';
  if (typeof text === 'string') return text;
  return text[language] ?? text[DEFAULT_LANGUAGE];
}

/** The text in every language it has, for searching. */
export function allTexts(text: TranslatableText): string[] {
  if (typeof text === 'string') return [text];
  return LANGUAGES.flatMap((language) => text[language] ?? []);
}
