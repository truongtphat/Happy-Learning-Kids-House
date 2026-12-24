import type { Choice } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../../../shared/ui/input-classes';
import { ImagePathField } from '../ImagePathField';
import {
  addChoice,
  MAX_CHOICES,
  MAX_SEVERAL_CHOICES,
  MIN_CHOICES,
  MIN_SEVERAL_CHOICES,
  removeChoice,
  setCorrect,
  toggleCorrect,
} from './choice-ops';
import { ItemLabelField } from './ItemLabelField';

interface ChoiceListEditorProps {
  choices: Choice[];
  readOnly: boolean;
  onChange: (choices: Choice[]) => void;
  /** Several choices are right, instead of exactly one. */
  several?: boolean;
}

export function ChoiceListEditor({
  choices,
  readOnly,
  onChange,
  several = false,
}: ChoiceListEditorProps) {
  const { t } = useTranslation();
  const correctGroupName = useId();
  const min = several ? MIN_SEVERAL_CHOICES : MIN_CHOICES;
  const max = several ? MAX_SEVERAL_CHOICES : MAX_CHOICES;

  function remove(id: string) {
    onChange(several ? choices.filter((choice) => choice.id !== id) : removeChoice(choices, id));
  }

  function updateChoice(id: string, patch: Partial<Choice>) {
    onChange(choices.map((choice) => (choice.id === id ? { ...choice, ...patch } : choice)));
  }

  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-heading text-lg font-semibold">{t('editor.sections.answers')}</h3>
      {choices.map((choice, index) => {
        const number = index + 1;
        return (
          <fieldset
            key={choice.id}
            className={`flex flex-col gap-3 rounded-2xl border p-4 ${choice.correct ? 'border-success bg-success-soft' : 'border-border'}`}
          >
            <legend className="px-1 font-bold">
              {t('editor.choice.choiceNumber', { number })}
            </legend>
            <label className="flex min-h-11 items-center gap-2">
              <input
                type={several ? 'checkbox' : 'radio'}
                name={several ? undefined : correctGroupName}
                checked={choice.correct === true}
                disabled={readOnly}
                onChange={() =>
                  onChange(
                    several ? toggleCorrect(choices, choice.id) : setCorrect(choices, choice.id),
                  )
                }
              />
              {t('editor.choice.correct')}
            </label>
            <ItemLabelField
              field={`choices.${index}.label`}
              label={t('editor.choice.labelField', { number })}
              value={choice.label}
              readOnly={readOnly}
              onChange={(label) => updateChoice(choice.id, { label })}
            />
            <label className="flex flex-col gap-1">
              {t('editor.choice.symbol')}
              <input
                type="text"
                maxLength={8}
                className={INPUT_CLASSES}
                value={choice.symbol ?? ''}
                disabled={readOnly}
                onChange={(event) =>
                  updateChoice(choice.id, { symbol: event.target.value || undefined })
                }
              />
              <span className="text-ink-soft">{t('editor.choice.symbolHelp')}</span>
            </label>
            <ImagePathField
              label={t('editor.choice.image')}
              value={choice.image}
              readOnly={readOnly}
              onChange={(image) => updateChoice(choice.id, { image })}
            />
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                checked={choice.hideLabel === true}
                disabled={readOnly}
                onChange={(event) => updateChoice(choice.id, { hideLabel: event.target.checked })}
              />
              {t('editor.choice.hideLabel')}
            </label>
            {readOnly ? null : (
              <div>
                <Button
                  size="compact"
                  variant="ghost"
                  disabled={choices.length <= min}
                  onClick={() => remove(choice.id)}
                >
                  {t('editor.choice.remove', { number })}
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
            disabled={choices.length >= max}
            onClick={() => onChange(addChoice(choices, max))}
          >
            {t('editor.choice.add')}
          </Button>
          <span className="text-ink-soft">
            {t(several ? 'editor.choice.severalLimitHelp' : 'editor.choice.limitHelp')}
          </span>
        </div>
      )}
    </div>
  );
}
