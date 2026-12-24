import type { Language } from '@dreamylearn/language';
import { type AcceptedAnswers, MAX_ANSWER_LENGTH } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../../../shared/ui/input-classes';
import { addAnswer, answersIn, canAddAnswer, changeAnswer, removeAnswer } from './answer-ops';

interface AcceptedAnswersFieldProps {
  accepted: AcceptedAnswers;
  language: Language;
  readOnly: boolean;
  onChange: (accepted: AcceptedAnswers) => void;
}

// Full keys, so i18n-check still finds unused ones; the compiler asks for each language.
const TITLES: Record<Language, string> = {
  en: 'editor.answers.titleEn',
  vi: 'editor.answers.titleVi',
};

/** The right answers in one language. */
export function AcceptedAnswersField({
  accepted,
  language,
  readOnly,
  onChange,
}: AcceptedAnswersFieldProps) {
  const { t } = useTranslation();
  const title = t(TITLES[language]);
  const answers = answersIn(accepted, language);

  return (
    <fieldset className="flex flex-col gap-3 rounded-2xl border border-border p-4">
      <legend className="px-1 font-bold">{title}</legend>
      {answers.map((answer, index) => {
        const number = index + 1;
        return (
          <div key={index} className="flex items-center gap-2">
            <input
              type="text"
              lang={language}
              aria-label={`${title}, ${t('editor.answers.answer', { number })}`}
              data-field={`accepted.${language}.${index}`}
              className={INPUT_CLASSES}
              value={answer}
              maxLength={MAX_ANSWER_LENGTH}
              disabled={readOnly}
              onChange={(event) =>
                onChange(changeAnswer(accepted, language, index, event.target.value))
              }
            />
            {readOnly || answers.length === 1 ? null : (
              <Button
                size="compact"
                variant="ghost"
                aria-label={`${title}, ${t('editor.answers.remove', { number })}`}
                onClick={() => onChange(removeAnswer(accepted, language, index))}
              >
                {t('editor.answers.remove', { number })}
              </Button>
            )}
          </div>
        );
      })}
      {readOnly ? null : (
        <div>
          <Button
            size="compact"
            variant="secondary"
            data-field={answers.length === 0 ? `accepted.${language}` : undefined}
            aria-label={`${title}, ${t('editor.answers.add')}`}
            disabled={!canAddAnswer(accepted, language)}
            onClick={() => onChange(addAnswer(accepted, language))}
          >
            {t('editor.answers.add')}
          </Button>
        </div>
      )}
    </fieldset>
  );
}
