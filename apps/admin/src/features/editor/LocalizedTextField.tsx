import {
  DEFAULT_LANGUAGE,
  type Language,
  LANGUAGES,
  type LocalizedText,
} from '@dreamylearn/language';
import { ToolIcon } from '@dreamylearn/ui';
import { useContext, useId } from 'react';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { LessonLanguageContext } from './lesson-language';

interface LocalizedTextFieldProps {
  label: string;
  value: LocalizedText | undefined;
  onChange: (value: LocalizedText) => void;
  readOnly: boolean;
  /** Place in the lesson details or activity, so a check can open the field. */
  field?: string;
  /** May stay empty in every language. */
  optional?: boolean;
  maxLength?: number;
}

type AddedLanguage = Exclude<Language, typeof DEFAULT_LANGUAGE>;

// Full keys, so i18n-check still finds unused ones; the compiler asks for each language.
const FIELD_LABELS: Record<Language, string> = {
  en: 'editor.fields.enLabel',
  vi: 'editor.fields.viLabel',
};
const MISSING_TEXTS: Record<AddedLanguage, string> = { vi: 'editor.viMissing' };

function isAdded(language: Language): language is AddedLanguage {
  return language !== DEFAULT_LANGUAGE;
}

// Only English is required in the schema, so an empty text in another language is left out
// instead of stored as "".
function withText(
  value: LocalizedText | undefined,
  changed: Language,
  text: string,
): LocalizedText {
  const next: LocalizedText = { en: '' };
  for (const language of LANGUAGES) {
    const nextText = language === changed ? text : (value?.[language] ?? '');
    if (nextText !== '') next[language] = nextText;
  }
  return next;
}

export function LocalizedTextField({
  label,
  value,
  onChange,
  readOnly,
  field,
  optional = false,
  maxLength,
}: LocalizedTextFieldProps) {
  const { t } = useTranslation();
  const id = useId();
  const lessonLanguage = useContext(LessonLanguageContext);
  const languages = [
    lessonLanguage,
    ...LANGUAGES.filter((language) => language !== lessonLanguage),
  ];
  const mayStayEmpty = optional && LANGUAGES.every((language) => !value?.[language]);

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(13rem,100%),1fr))] gap-3">
      {languages.map((language) => {
        const text = value?.[language] ?? '';
        const missingText =
          isAdded(language) && text === '' && !mayStayEmpty ? MISSING_TEXTS[language] : undefined;
        const inputId = `${id}-${language}`;
        const missingId = `${inputId}-missing`;
        return (
          <div key={language} className="flex flex-col gap-1">
            <label htmlFor={inputId}>{t(FIELD_LABELS[language], { label })}</label>
            <input
              id={inputId}
              type="text"
              lang={isAdded(language) ? language : undefined}
              data-field={field ? `${field}.${language}` : undefined}
              aria-describedby={missingText ? missingId : undefined}
              className={`${INPUT_CLASSES} ${missingText ? 'outline-2 -outline-offset-2 outline-retry' : ''}`}
              value={text}
              maxLength={maxLength}
              disabled={readOnly}
              onChange={(event) => onChange(withText(value, language, event.target.value))}
            />
            {missingText ? (
              <span id={missingId} className="flex items-center gap-1">
                <ToolIcon name="warn" size={18} className="text-retry" />
                {t(missingText)}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
