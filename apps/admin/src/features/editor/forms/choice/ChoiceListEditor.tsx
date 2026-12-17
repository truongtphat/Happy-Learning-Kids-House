import type { Choice } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { addChoice, MAX_CHOICES, MIN_CHOICES, removeChoice, setCorrect } from './choice-ops';
import { ItemLabelField } from './ItemLabelField';

interface ChoiceListEditorProps {
  choices: Choice[];
  readOnly: boolean;
  onChange: (choices: Choice[]) => void;
}

export function ChoiceListEditor({ choices, readOnly, onChange }: ChoiceListEditorProps) {
  const { t } = useTranslation();
  const correctGroupName = useId();

  function updateChoice(id: string, patch: Partial<Choice>) {
    onChange(choices.map((choice) => (choice.id === id ? { ...choice, ...patch } : choice)));
  }

  return (
    <div className="flex flex-col gap-4">
      <h4 className="font-heading text-lg">{t('editor.choice.heading')}</h4>
      {choices.map((choice, index) => {
        const number = index + 1;
        return (
          <fieldset
            key={choice.id}
            className="flex flex-col gap-3 rounded-md border border-border p-3"
          >
            <legend className="px-1 text-base font-semibold">
              {t('editor.choice.choiceNumber', { number })}
            </legend>
            <span className="text-sm text-ink-soft">
              {t('editor.choice.idLabel', { id: choice.id })}
            </span>
            <ItemLabelField
              label={t('editor.choice.labelField', { number })}
              value={choice.label}
              readOnly={readOnly}
              onChange={(label) => updateChoice(choice.id, { label })}
            />
            <label className="flex flex-col gap-1 text-base">
              {t('editor.choice.symbol')}
              <input
                type="text"
                maxLength={8}
                className="rounded-md border border-border p-2 text-base"
                value={choice.symbol ?? ''}
                disabled={readOnly}
                onChange={(event) =>
                  updateChoice(choice.id, { symbol: event.target.value || undefined })
                }
              />
              <span className="text-sm text-ink-soft">{t('editor.choice.symbolHelp')}</span>
            </label>
            <label className="flex flex-col gap-1 text-base">
              {t('editor.choice.image')}
              <input
                type="text"
                className="rounded-md border border-border p-2 text-base"
                value={choice.image ?? ''}
                disabled={readOnly}
                onChange={(event) =>
                  updateChoice(choice.id, { image: event.target.value || undefined })
                }
              />
              <span className="text-sm text-ink-soft">{t('editor.choice.imageHelp')}</span>
            </label>
            <label className="flex items-center gap-2 text-base">
              <input
                type="checkbox"
                checked={choice.hideLabel === true}
                disabled={readOnly}
                onChange={(event) => updateChoice(choice.id, { hideLabel: event.target.checked })}
              />
              {t('editor.choice.hideLabel')}
            </label>
            <label className="flex items-center gap-2 text-base">
              <input
                type="radio"
                name={correctGroupName}
                checked={choice.correct === true}
                disabled={readOnly}
                onChange={() => onChange(setCorrect(choices, choice.id))}
              />
              {t('editor.choice.correct')}
            </label>
            {readOnly ? null : (
              <div>
                <Button
                  variant="ghost"
                  disabled={choices.length <= MIN_CHOICES}
                  onClick={() => onChange(removeChoice(choices, choice.id))}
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
            variant="secondary"
            disabled={choices.length >= MAX_CHOICES}
            onClick={() => onChange(addChoice(choices))}
          >
            {t('editor.choice.add')}
          </Button>
          <span className="text-sm text-ink-soft">{t('editor.choice.limitHelp')}</span>
        </div>
      )}
    </div>
  );
}
