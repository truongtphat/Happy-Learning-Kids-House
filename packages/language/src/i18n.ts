import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';

import { DEFAULT_LANGUAGE, type Language, toLanguage } from './languages';

const STORAGE_KEY = 'dreamylearn.language';

/** Starts the interface in the saved language. The type demands a text file for every language. */
export function startI18n(texts: Record<Language, object>): typeof i18n {
  void i18n.use(initReactI18next).init({
    resources: Object.fromEntries(
      Object.entries(texts).map(([language, translation]) => [language, { translation }]),
    ),
    lng: toLanguage(localStorage.getItem(STORAGE_KEY)),
    fallbackLng: DEFAULT_LANGUAGE,
    interpolation: { escapeValue: false },
  });
  return i18n;
}

export function changeLanguage(language: Language) {
  localStorage.setItem(STORAGE_KEY, language);
  document.documentElement.lang = language;
  return i18n.changeLanguage(language);
}

export function useLanguage(): Language {
  return toLanguage(useTranslation().i18n.language);
}
