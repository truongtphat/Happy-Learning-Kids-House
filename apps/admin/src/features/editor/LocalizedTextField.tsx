import type { LocalizedText } from '@dreamylearn/lesson-schema';
import { ToolIcon } from '@dreamylearn/ui';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../shared/ui/input-classes';

interface LocalizedTextFieldProps {
  label: string;
  value: LocalizedText | undefined;
  onChange: (value: LocalizedText) => void;
  readOnly: boolean;
  /** Place in the lesson details or activity, so a check can open the field. */
  field?: string;
  /** May stay empty in both languages. */
  optional?: boolean;
}

// Vietnamese is optional in the schema, so an empty VI is left out instead of stored as "".
export function LocalizedTextField({
  label,
  value,
  onChange,
  readOnly,
  field,
  optional = false,
}: LocalizedTextFieldProps) {
  const { t } = useTranslation();
  const enId = useId();
  const viId = useId();
  const missingId = useId();
  const en = value?.en ?? '';
  const vi = value?.vi ?? '';
  const viMissing = vi === '' && !(optional && en === '');

  function emit(nextEn: string, nextVi: string) {
    onChange(nextVi === '' ? { en: nextEn } : { en: nextEn, vi: nextVi });
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(13rem,100%),1fr))] gap-3">
      <label htmlFor={enId} className="flex flex-col gap-1">
        {t('editor.fields.enLabel', { label })}
        <input
          id={enId}
          type="text"
          data-field={field ? `${field}.en` : undefined}
          className={INPUT_CLASSES}
          value={en}
          disabled={readOnly}
          onChange={(event) => emit(event.target.value, vi)}
        />
      </label>
      <div className="flex flex-col gap-1">
        <label htmlFor={viId}>{t('editor.fields.viLabel', { label })}</label>
        <input
          id={viId}
          type="text"
          lang="vi"
          data-field={field ? `${field}.vi` : undefined}
          aria-describedby={viMissing ? missingId : undefined}
          className={`${INPUT_CLASSES} ${viMissing ? 'outline-2 -outline-offset-2 outline-retry' : ''}`}
          value={vi}
          disabled={readOnly}
          onChange={(event) => emit(en, event.target.value)}
        />
        {viMissing ? (
          <span id={missingId} className="flex items-center gap-1">
            <ToolIcon name="warn" size={18} className="text-retry" />
            {t('editor.viMissing')}
          </span>
        ) : null}
      </div>
    </div>
  );
}
