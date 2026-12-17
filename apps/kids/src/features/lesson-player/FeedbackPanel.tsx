import type { LocalizedText } from '@dreamylearn/lesson-schema';
import { useTranslation } from 'react-i18next';

import type { Language } from '../../shared/i18n/i18n';
import { localize } from '../../shared/i18n/localize';
import type { CheckResult } from './template';

export type FeedbackPanelProps = {
  result: CheckResult;
  feedback: { correct: LocalizedText; retry: LocalizedText };
  hint?: LocalizedText;
  language: Language;
};

export function FeedbackPanel({ result, feedback, hint, language }: FeedbackPanelProps) {
  const { t } = useTranslation();
  if (result === 'none') return null;
  const message = result === 'correct' ? feedback.correct : feedback.retry;
  return (
    <div
      role="status"
      className={`flex flex-col gap-2 rounded-[var(--radius-card)] p-4 text-center text-xl text-ink ${
        result === 'correct' ? 'bg-success-soft' : 'bg-retry-soft'
      }`}
    >
      <p>{localize(message, language)}</p>
      {hint ? (
        <p>
          <span className="font-heading">{t('lesson.hint')}:</span> {localize(hint, language)}
        </p>
      ) : null}
    </div>
  );
}
