import { DEFAULT_LANGUAGE, isLanguage, type Language } from './languages';

const LANGUAGE_ISLAND = 'language';

/** The language a lesson teaches: the one its level names, else English on Language Island, else none. */
export function taughtLanguage(
  island: string,
  levelLanguage: string | null | undefined,
): Language | undefined {
  if (isLanguage(levelLanguage)) return levelLanguage;
  return island === LANGUAGE_ISLAND ? DEFAULT_LANGUAGE : undefined;
}
