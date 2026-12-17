import type { ItemLabel, LocalizedText } from '@dreamylearn/lesson-schema';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { LocalizedTextField } from '../../LocalizedTextField';

interface ItemLabelFieldProps {
  label: string;
  value: ItemLabel;
  onChange: (value: ItemLabel) => void;
  readOnly: boolean;
}

// A plain label is the same text in every language; a translated label has its own EN and VI text.
export function ItemLabelField({ label, value, onChange, readOnly }: ItemLabelFieldProps) {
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
        className="flex flex-wrap gap-4 text-base"
      >
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name={modeGroupName}
            checked={!translated}
            disabled={readOnly}
            onChange={switchToPlain}
          />
          {t('editor.choice.sameInBoth')}
        </label>
        <label className="flex items-center gap-2">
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
          label={label}
          value={value as LocalizedText}
          readOnly={readOnly}
          onChange={onChange}
        />
      ) : (
        <label htmlFor={plainInputId} className="flex flex-col gap-1 text-base">
          {label}
          <input
            id={plainInputId}
            type="text"
            className="rounded-md border border-border p-2 text-base"
            value={value}
            disabled={readOnly}
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
      )}
    </div>
  );
}
