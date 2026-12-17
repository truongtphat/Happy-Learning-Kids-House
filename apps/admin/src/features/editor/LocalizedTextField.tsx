import type { LocalizedText } from '@dreamylearn/lesson-schema';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

interface LocalizedTextFieldProps {
  label: string;
  value: LocalizedText | undefined;
  onChange: (value: LocalizedText) => void;
  readOnly: boolean;
}

// Vietnamese is optional in the schema, so an empty VI is left out instead of stored as "".
export function LocalizedTextField({ label, value, onChange, readOnly }: LocalizedTextFieldProps) {
  const { t } = useTranslation();
  const enId = useId();
  const viId = useId();
  const en = value?.en ?? '';
  const vi = value?.vi ?? '';

  function emit(nextEn: string, nextVi: string) {
    onChange(nextVi === '' ? { en: nextEn } : { en: nextEn, vi: nextVi });
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={enId} className="flex flex-col gap-1 text-base">
        {t('editor.fields.enLabel', { label })}
        <input
          id={enId}
          type="text"
          className="rounded-md border border-border p-2 text-base"
          value={en}
          disabled={readOnly}
          onChange={(event) => emit(event.target.value, vi)}
        />
      </label>
      <label htmlFor={viId} className="flex flex-col gap-1 text-base">
        {t('editor.fields.viLabel', { label })}
        <input
          id={viId}
          type="text"
          className="rounded-md border border-border p-2 text-base"
          value={vi}
          disabled={readOnly}
          onChange={(event) => emit(en, event.target.value)}
        />
      </label>
      {vi === '' ? <span className="text-sm text-ink-soft">{t('editor.viMissing')}</span> : null}
    </div>
  );
}
