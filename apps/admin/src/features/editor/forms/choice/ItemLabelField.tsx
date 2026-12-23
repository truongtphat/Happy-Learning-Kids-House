import type { ItemLabel, LocalizedText } from '@dreamylearn/lesson-schema';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../../../shared/ui/input-classes';
import { LocalizedTextField } from '../../LocalizedTextField';

interface ItemLabelFieldProps {
  label: string;
  value: ItemLabel;
  onChange: (value: ItemLabel) => void;
  readOnly: boolean;
  /** Place in the activity, so a check can open the field. */
  field?: string;
}

// A plain label is the same text in every language; a translated label has its own EN and VI text.
export function ItemLabelField({ label, value, onChange, readOnly, field }: ItemLabelFieldProps) {
  const { t } = useTranslation();
  const modeGroupName = useId();
  const plainInputId = useId();
  const translated = typeof value !== 'string';

  function switchToPlain() {
    onChange(typeof value === 'string' ? value : value.en);
  }

  function switchToTranslated() {
    onChange(typeof value === 'string' ? { en: value } : value);
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        role="radiogroup"
        aria-label={`${label}: ${t('editor.choice.sameInBoth')} / ${t('editor.choice.translated')}`}
        className="flex flex-wrap gap-4"
      >
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="radio"
            name={modeGroupName}
            checked={!translated}
            disabled={readOnly}
            onChange={switchToPlain}
          />
          {t('editor.choice.sameInBoth')}
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="radio"
            name={modeGroupName}
            checked={translated}
            disabled={readOnly}
            onChange={switchToTranslated}
          />
          {t('editor.choice.translated')}
        </label>
      </div>
      {translated ? (
        <LocalizedTextField
          field={field}
          label={label}
          value={value as LocalizedText}
          readOnly={readOnly}
          onChange={onChange}
        />
      ) : (
        <label htmlFor={plainInputId} className="flex flex-col gap-1">
          {label}
          <input
            id={plainInputId}
            type="text"
            data-field={field ? `${field}.en` : undefined}
            className={INPUT_CLASSES}
            value={value}
            disabled={readOnly}
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
      )}
    </div>
  );
}
