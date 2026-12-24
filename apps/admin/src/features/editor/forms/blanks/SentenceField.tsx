import { DEFAULT_LANGUAGE, type Language, LANGUAGES } from '@dreamylearn/language';
import type { FillBlankActivity } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { ItemLabelField } from '../choice/ItemLabelField';
import { canAddBlank, makeBlank } from './blank-ops';

interface SentenceFieldProps {
  activity: FillBlankActivity;
  readOnly: boolean;
  onChange: (patch: Partial<FillBlankActivity>) => void;
}

// Full keys, so i18n-check still finds unused ones; the compiler asks for each language.
const MAKE_BLANK_TEXTS: Record<Language, string> = {
  en: 'editor.blanks.makeBlankEn',
  vi: 'editor.blanks.makeBlankVi',
};

/** The sentence; a word marked in it becomes a blank. */
export function SentenceField({ activity, readOnly, onChange }: SentenceFieldProps) {
  const { t } = useTranslation();
  const container = useRef<HTMLDivElement>(null);
  const isPlain = typeof activity.text === 'string';
  const languages: readonly Language[] = isPlain ? [DEFAULT_LANGUAGE] : LANGUAGES;

  function handleMakeBlank(language: Language) {
    const input = container.current?.querySelector<HTMLInputElement>(
      `[data-field="text.${language}"]`,
    );
    if (!input) return;
    const patch = makeBlank(activity, language, {
      start: input.selectionStart ?? 0,
      end: input.selectionEnd ?? 0,
    });
    if (patch) onChange(patch);
    else input.focus();
  }

  return (
    <div ref={container} className="flex flex-col gap-3">
      <ItemLabelField
        field="text"
        label={t('editor.blanks.sentence')}
        value={activity.text}
        readOnly={readOnly}
        onChange={(text) => onChange({ text })}
      />
      {readOnly ? null : (
        <>
          <p className="text-ink-soft">{t('editor.blanks.sentenceHelp')}</p>
          <div className="flex flex-wrap gap-2">
            {languages.map((language) => (
              <Button
                key={language}
                size="compact"
                variant="secondary"
                disabled={!canAddBlank(activity, language)}
                onClick={() => handleMakeBlank(language)}
              >
                {t(isPlain ? 'editor.blanks.makeBlank' : MAKE_BLANK_TEXTS[language])}
              </Button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
