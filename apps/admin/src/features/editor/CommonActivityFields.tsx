import type { Activity, LocalizedText } from '@dreamylearn/lesson-schema';
import { useTranslation } from 'react-i18next';

import { LocalizedTextField } from './LocalizedTextField';

interface CommonActivityFieldsProps {
  activity: Activity;
  readOnly: boolean;
  onChange: (patch: Partial<Activity>) => void;
}

function isBlank(value: LocalizedText | undefined): boolean {
  return (value?.en ?? '') === '' && (value?.vi ?? '') === '';
}

// Fields every activity type shares; per-template fields live in the ActivityForm registry.
export function CommonActivityFields({ activity, readOnly, onChange }: CommonActivityFieldsProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4">
      <LocalizedTextField
        label={t('editor.fields.prompt')}
        value={activity.prompt}
        readOnly={readOnly}
        onChange={(prompt) => onChange({ prompt })}
      />
      <LocalizedTextField
        label={t('editor.fields.hint')}
        value={activity.hint}
        readOnly={readOnly}
        onChange={(hint) => onChange({ hint: isBlank(hint) ? undefined : hint })}
      />
      <LocalizedTextField
        label={t('editor.fields.correct')}
        value={activity.feedback.correct}
        readOnly={readOnly}
        onChange={(correct) => onChange({ feedback: { ...activity.feedback, correct } })}
      />
      <LocalizedTextField
        label={t('editor.fields.retry')}
        value={activity.feedback.retry}
        readOnly={readOnly}
        onChange={(retry) => onChange({ feedback: { ...activity.feedback, retry } })}
      />
    </div>
  );
}
