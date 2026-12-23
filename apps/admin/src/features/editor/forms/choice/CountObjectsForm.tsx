import type { CountObjectsActivity } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../../../shared/ui/input-classes';
import type { ActivityFormProps } from '../../activity-forms';
import { ImagePathField } from '../ImagePathField';
import {
  addNumberChoice,
  clampInteger,
  ensureCountInChoices,
  MAX_CHOICE_NUMBER,
  MAX_CHOICES,
  MIN_CHOICE_NUMBER,
  MIN_CHOICES,
} from './choice-ops';
import { ItemLabelField } from './ItemLabelField';

interface CountObjectsFormProps {
  activity: CountObjectsActivity;
  readOnly: boolean;
  onChange: ActivityFormProps['onChange'];
}

const MIN_COUNT = 1;
const MAX_COUNT = 10;

export function CountObjectsForm({ activity, readOnly, onChange }: CountObjectsFormProps) {
  const { t } = useTranslation();
  const { choices, count, object } = activity;
  const countMissingFromChoices = !choices.includes(count);

  function changeCount(rawValue: string) {
    const nextCount = clampInteger(Number(rawValue), MIN_COUNT, MAX_COUNT);
    onChange({ count: nextCount, choices: ensureCountInChoices(choices, nextCount) });
  }

  function changeChoice(index: number, rawValue: string) {
    const nextValue = clampInteger(Number(rawValue), MIN_CHOICE_NUMBER, MAX_CHOICE_NUMBER);
    onChange({
      choices: choices.map((value, position) => (position === index ? nextValue : value)),
    });
  }

  function removeChoice(index: number) {
    onChange({ choices: choices.filter((_, position) => position !== index) });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <ItemLabelField
          field="object.label"
          label={t('editor.count.objectLabel')}
          value={object.label}
          readOnly={readOnly}
          onChange={(label) => onChange({ object: { ...object, label } })}
        />
        <label className="flex flex-col gap-1">
          {t('editor.choice.symbol')}
          <input
            type="text"
            maxLength={8}
            className={INPUT_CLASSES}
            value={object.symbol ?? ''}
            disabled={readOnly}
            onChange={(event) =>
              onChange({ object: { ...object, symbol: event.target.value || undefined } })
            }
          />
          <span className="text-ink-soft">{t('editor.choice.symbolHelp')}</span>
        </label>
        <ImagePathField
          label={t('editor.choice.image')}
          value={object.image}
          readOnly={readOnly}
          onChange={(image) => onChange({ object: { ...object, image } })}
        />
      </div>

      <label className="flex flex-col gap-1">
        {t('editor.count.count')}
        <input
          type="number"
          min={MIN_COUNT}
          max={MAX_COUNT}
          data-field="count"
          className={INPUT_CLASSES}
          value={count}
          disabled={readOnly}
          onChange={(event) => changeCount(event.target.value)}
        />
        <span className="text-ink-soft">{t('editor.count.countHelp')}</span>
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className="font-heading text-lg font-semibold">{t('editor.count.choices')}</legend>
        {choices.map((value, index) => {
          const number = index + 1;
          return (
            <div key={index} className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1">
                {t('editor.count.choiceNumber', { number })}
                <input
                  type="number"
                  min={MIN_CHOICE_NUMBER}
                  max={MAX_CHOICE_NUMBER}
                  data-field={`choices.${index}`}
                  className={INPUT_CLASSES}
                  value={value}
                  disabled={readOnly}
                  onChange={(event) => changeChoice(index, event.target.value)}
                />
              </label>
              {readOnly ? null : (
                <Button
                  size="compact"
                  variant="ghost"
                  disabled={choices.length <= MIN_CHOICES}
                  onClick={() => removeChoice(index)}
                >
                  {t('editor.count.removeChoice', { number })}
                </Button>
              )}
            </div>
          );
        })}
        {readOnly ? null : (
          <div>
            <Button
              size="compact"
              variant="secondary"
              disabled={choices.length >= MAX_CHOICES}
              onClick={() => onChange({ choices: addNumberChoice(choices) })}
            >
              {t('editor.count.add')}
            </Button>
          </div>
        )}
        <span className="text-ink-soft">{t('editor.count.choicesHelp')}</span>
        {countMissingFromChoices ? (
          <p role="alert" className="text-retry">
            {t('editor.count.missingCount', { count })}
          </p>
        ) : null}
      </fieldset>
    </div>
  );
}
