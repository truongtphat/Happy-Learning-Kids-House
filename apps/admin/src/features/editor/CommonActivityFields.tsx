import { allTexts } from '@dreamylearn/language';
import type { Activity, LocalizedText } from '@dreamylearn/lesson-schema';
import { useTranslation } from 'react-i18next';

import type { ActivityFormProps } from './activity-forms';
import { LocalizedTextField } from './LocalizedTextField';

// Fields every activity type shares; per-template fields live in the ActivityForm registry.

function isBlank(value: LocalizedText | undefined): boolean {
  return value === undefined || allTexts(value).every((text) => text === '');
}

export function PromptField({ activity, readOnly, onChange }: ActivityFormProps) {
  const { t } = useTranslation();
  return (
    <LocalizedTextField
      field="prompt"
      label={t('editor.fields.prompt')}
      value={activity.prompt}
      readOnly={readOnly}
      onChange={(prompt) => onChange({ prompt })}
    />
  );
}

export function FeedbackFields({ activity, readOnly, onChange }: ActivityFormProps) {
  const { t } = useTranslation();
  const changeFeedback = (patch: Partial<Activity['feedback']>) =>
    onChange({ feedback: { ...activity.feedback, ...patch } });

  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-2 font-heading text-lg font-semibold focus-visible:outline-3 focus-visible:outline-primary">
        {t('editor.sections.feedback')}
      </summary>
      <div className="flex flex-col gap-4 pt-2">
        <LocalizedTextField
          field="hint"
          label={t('editor.fields.hint')}
          value={activity.hint}
          optional
          readOnly={readOnly}
          onChange={(hint) => onChange({ hint: isBlank(hint) ? undefined : hint })}
        />
        <LocalizedTextField
          field="feedback.correct"
          label={t('editor.fields.correct')}
          value={activity.feedback?.correct}
          readOnly={readOnly}
          onChange={(correct) => changeFeedback({ correct })}
        />
        <LocalizedTextField
          field="feedback.retry"
          label={t('editor.fields.retry')}
          value={activity.feedback?.retry}
          readOnly={readOnly}
          onChange={(retry) => changeFeedback({ retry })}
        />
      </div>
    </details>
  );
}
