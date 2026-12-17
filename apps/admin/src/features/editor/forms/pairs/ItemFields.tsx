import type { Item } from '@dreamylearn/lesson-schema';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { ItemLabelField } from '../choice/ItemLabelField';

interface ItemFieldsProps {
  label: string;
  value: Item;
  readOnly: boolean;
  onChange: (value: Item) => void;
}

export function ItemFields({ label, value, readOnly, onChange }: ItemFieldsProps) {
  const { t } = useTranslation();
  const symbolId = useId();
  const hideLabelId = useId();

  return (
    <div className="flex flex-col gap-3">
      <ItemLabelField
        label={label}
        value={value.label}
        readOnly={readOnly}
        onChange={(itemLabel) => onChange({ ...value, label: itemLabel })}
      />
      <label htmlFor={symbolId} className="flex flex-col gap-1 text-base">
        {t('editor.pairs.symbol')}
        <input
          id={symbolId}
          type="text"
          maxLength={8}
          className="rounded-md border border-border p-2 text-base"
          value={value.symbol ?? ''}
          disabled={readOnly}
          onChange={(event) => onChange({ ...value, symbol: event.target.value || undefined })}
        />
      </label>
      <label htmlFor={hideLabelId} className="flex items-center gap-2 text-base">
        <input
          id={hideLabelId}
          type="checkbox"
          checked={value.hideLabel === true}
          disabled={readOnly}
          onChange={(event) => onChange({ ...value, hideLabel: event.target.checked })}
        />
        {t('editor.pairs.hideLabel')}
      </label>
    </div>
  );
}
