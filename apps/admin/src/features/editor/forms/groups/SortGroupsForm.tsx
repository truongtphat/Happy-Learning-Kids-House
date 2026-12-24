import type { SortGroup, SortGroupsActivity, SortItem } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../../../shared/ui/input-classes';
import type { ActivityFormProps } from '../../activity-forms';
import { ItemLabelField } from '../choice/ItemLabelField';
import { ItemFields } from '../pairs/ItemFields';
import {
  addGroup,
  addSortItem,
  MAX_GROUPS,
  MAX_SORT_ITEMS,
  MIN_GROUPS,
  MIN_SORT_ITEMS,
  removeGroup,
  removeSortItem,
} from './group-ops';

interface SortGroupsFormProps {
  activity: SortGroupsActivity;
  readOnly: boolean;
  onChange: ActivityFormProps['onChange'];
}

const FIELDSET_CLASSES = 'flex flex-col gap-3 rounded-2xl border border-border p-4';

export function SortGroupsForm({ activity, readOnly, onChange }: SortGroupsFormProps) {
  const { t } = useTranslation();
  const { groups, items } = activity;

  function changeGroup(id: string, patch: Partial<SortGroup>) {
    onChange({ groups: groups.map((group) => (group.id === id ? { ...group, ...patch } : group)) });
  }

  function changeItem(id: string, patch: Partial<SortItem>) {
    onChange({ items: items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  }

  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-heading text-lg font-semibold">{t('editor.groups.heading')}</h3>
      <p className="text-ink-soft">{t('editor.groups.limitHelp')}</p>
      {groups.map((group, index) => (
        <fieldset key={group.id} className={FIELDSET_CLASSES}>
          <legend className="px-1 font-bold">
            {t('editor.groups.groupNumber', { number: index + 1 })}
          </legend>
          <ItemLabelField
            field={`groups.${index}.label`}
            label={t('editor.groups.groupLabel', { number: index + 1 })}
            value={group.label}
            readOnly={readOnly}
            onChange={(label) => changeGroup(group.id, { label })}
          />
          {readOnly ? null : (
            <div>
              <Button
                size="compact"
                variant="ghost"
                disabled={groups.length <= MIN_GROUPS}
                onClick={() => onChange(removeGroup(activity, group.id))}
              >
                {t('editor.groups.removeGroup', { number: index + 1 })}
              </Button>
            </div>
          )}
        </fieldset>
      ))}
      {readOnly ? null : (
        <div>
          <Button
            size="compact"
            variant="secondary"
            disabled={groups.length >= MAX_GROUPS}
            onClick={() => onChange({ groups: addGroup(groups) })}
          >
            {t('editor.groups.addGroup')}
          </Button>
        </div>
      )}
      {items.map((item, index) => {
        const number = index + 1;
        return (
          <fieldset key={item.id} className={FIELDSET_CLASSES}>
            <legend className="px-1 font-bold">{t('editor.groups.itemNumber', { number })}</legend>
            <label className="flex flex-col gap-1">
              {t('editor.groups.belongsTo', { number })}
              <select
                className={INPUT_CLASSES}
                value={item.group}
                disabled={readOnly}
                onChange={(event) => changeItem(item.id, { group: event.target.value })}
              >
                {groups.map(({ id, label }, groupIndex) => (
                  <option key={id} value={id}>
                    {`${groupIndex + 1}. ${typeof label === 'string' ? label : label.en}`}
                  </option>
                ))}
              </select>
            </label>
            <ItemFields
              field={`items.${index}.label`}
              label={t('editor.groups.itemLabel', { number })}
              value={item}
              readOnly={readOnly}
              onChange={(value) => changeItem(item.id, value)}
            />
            {readOnly ? null : (
              <div>
                <Button
                  size="compact"
                  variant="ghost"
                  disabled={items.length <= MIN_SORT_ITEMS}
                  onClick={() => onChange({ items: removeSortItem(items, item.id) })}
                >
                  {t('editor.groups.removeItem', { number })}
                </Button>
              </div>
            )}
          </fieldset>
        );
      })}
      {readOnly ? null : (
        <div>
          <Button
            size="compact"
            variant="secondary"
            disabled={items.length >= MAX_SORT_ITEMS}
            onClick={() => onChange({ items: addSortItem(activity) })}
          >
            {t('editor.groups.addItem')}
          </Button>
        </div>
      )}
    </div>
  );
}
