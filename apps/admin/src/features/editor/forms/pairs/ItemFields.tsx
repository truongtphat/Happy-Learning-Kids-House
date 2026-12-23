import type { Item } from '@dreamylearn/lesson-schema';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../../../shared/ui/input-classes';
import { ItemLabelField } from '../choice/ItemLabelField';
import { ImagePathField } from '../ImagePathField';

interface ItemFieldsProps {
  label: string;
  value: Item;
  readOnly: boolean;
  field?: string;
  onChange: (value: Item) => void;
}

export function ItemFields({ label, value, readOnly, field, onChange }: ItemFieldsProps) {
  const { t } = useTranslation();
  const symbolId = useId();
  const hideLabelId = useId();

  return (
    <div className="flex flex-col gap-3">
      <ItemLabelField
        field={field}
        label={label}
        value={value.label}
        readOnly={readOnly}
        onChange={(itemLabel) => onChange({ ...value, label: itemLabel })}
      />
      <label htmlFor={symbolId} className="flex flex-col gap-1">
        {t('editor.pairs.symbol')}
        <input
          id={symbolId}
          type="text"
          maxLength={8}
          className={INPUT_CLASSES}
          value={value.symbol ?? ''}
          disabled={readOnly}
          onChange={(event) => onChange({ ...value, symbol: event.target.value || undefined })}
        />
      </label>
      <ImagePathField
        label={t('editor.choice.image')}
        value={value.image}
        readOnly={readOnly}
        onChange={(image) => onChange({ ...value, image })}
      />
      <label htmlFor={hideLabelId} className="flex min-h-11 items-center gap-2">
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
