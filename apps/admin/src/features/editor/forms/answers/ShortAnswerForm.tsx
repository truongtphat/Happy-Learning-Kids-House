import { LANGUAGES } from '@dreamylearn/language';
import { MAX_SAMPLE_LENGTH, type ShortAnswerActivity } from '@dreamylearn/lesson-schema';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../../../shared/ui/input-classes';
import type { ActivityFormProps } from '../../activity-forms';
import { LocalizedTextField } from '../../LocalizedTextField';
import { ImagePathField } from '../ImagePathField';
import { AcceptedAnswersField } from './AcceptedAnswersField';
import { changeKind } from './answer-ops';

interface ShortAnswerFormProps {
  activity: ShortAnswerActivity;
  readOnly: boolean;
  onChange: ActivityFormProps['onChange'];
}

export function ShortAnswerForm({ activity, readOnly, onChange }: ShortAnswerFormProps) {
  const { t } = useTranslation();
  const { accepted, sample, image } = activity;

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        {t('editor.answers.kind')}
        <select
          className={INPUT_CLASSES}
          value={accepted ? 'right' : 'own'}
          disabled={readOnly}
          onChange={(event) => onChange(changeKind(event.target.value === 'own'))}
        >
          <option value="right">{t('editor.answers.kindRight')}</option>
          <option value="own">{t('editor.answers.kindOwn')}</option>
        </select>
      </label>
      <p className="text-ink-soft">
        {t(accepted ? 'editor.answers.rightHelp' : 'editor.answers.ownHelp')}
      </p>
      <p className="text-ink-soft">{t('editor.answers.notSaved')}</p>
      <ImagePathField
        label={t('editor.choice.image')}
        value={image}
        readOnly={readOnly}
        onChange={(next) => onChange({ image: next })}
      />
      {accepted ? (
        LANGUAGES.map((language) => (
          <AcceptedAnswersField
            key={language}
            accepted={accepted}
            language={language}
            readOnly={readOnly}
            onChange={(next) => onChange({ accepted: next })}
          />
        ))
      ) : (
        <LocalizedTextField
          field="sample"
          label={t('editor.answers.sample')}
          value={sample}
          maxLength={MAX_SAMPLE_LENGTH}
          readOnly={readOnly}
          onChange={(next) => onChange({ sample: next })}
        />
      )}
    </div>
  );
}
