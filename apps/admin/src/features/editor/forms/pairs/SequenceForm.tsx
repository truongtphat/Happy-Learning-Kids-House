import type { SequenceActivity, SequenceItem } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import type { ActivityFormProps } from '../../activity-forms';
import { ItemLabelField } from '../choice/ItemLabelField';
import { addItem, MAX_ITEMS, MIN_ITEMS, moveItem, removeItem } from './sequence-ops';

interface SequenceFormProps {
  activity: SequenceActivity;
  readOnly: boolean;
  onChange: ActivityFormProps['onChange'];
}

export function SequenceForm({ activity, readOnly, onChange }: SequenceFormProps) {
  const { t } = useTranslation();
  const items = activity.items;

  function updateItem(id: string, patch: Partial<SequenceItem>) {
    onChange({ items: items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  }

  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-heading text-lg font-semibold">{t('editor.sequence.heading')}</h3>
      <p className="text-ink-soft">{t('editor.sequence.help')}</p>
      {items.map((item, index) => {
        const number = index + 1;
        return (
          <fieldset
            key={item.id}
            className="flex flex-col gap-3 rounded-2xl border border-border p-4"
          >
            <legend className="px-1 font-bold">{t('editor.sequence.position', { number })}</legend>
            <ItemLabelField
              field={`items.${index}.label`}
              label={t('editor.sequence.itemLabel', { number })}
              value={item.label}
              readOnly={readOnly}
              onChange={(label) => updateItem(item.id, { label })}
            />
            {readOnly ? null : (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="compact"
                  variant="ghost"
                  disabled={index === 0}
                  onClick={() => onChange({ items: moveItem(items, item.id, -1) })}
                >
                  {t('editor.sequence.moveUp', { number })}
                </Button>
                <Button
                  size="compact"
                  variant="ghost"
                  disabled={index === items.length - 1}
                  onClick={() => onChange({ items: moveItem(items, item.id, 1) })}
                >
                  {t('editor.sequence.moveDown', { number })}
                </Button>
                <Button
                  size="compact"
                  variant="ghost"
                  disabled={items.length <= MIN_ITEMS}
                  onClick={() => onChange({ items: removeItem(items, item.id) })}
                >
                  {t('editor.sequence.remove', { number })}
                </Button>
              </div>
            )}
          </fieldset>
        );
      })}
      {readOnly ? null : (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="compact"
            variant="secondary"
            disabled={items.length >= MAX_ITEMS}
            onClick={() => onChange({ items: addItem(items) })}
          >
            {t('editor.sequence.add')}
          </Button>
          <span className="text-ink-soft">{t('editor.sequence.limitHelp')}</span>
        </div>
      )}
    </div>
  );
}
