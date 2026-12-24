import type { BlankInput, FillBlankActivity, ItemLabel } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../../../shared/ui/input-classes';
import type { ActivityFormProps } from '../../activity-forms';
import { ItemLabelField } from '../choice/ItemLabelField';
import { ImagePathField } from '../ImagePathField';
import { addTile, canAddTile, changeInput, removeBlank, removeTile } from './blank-ops';
import { SentenceField } from './SentenceField';

interface FillBlankFormProps {
  activity: FillBlankActivity;
  readOnly: boolean;
  onChange: ActivityFormProps['onChange'];
}

const INPUT_TEXTS: Record<BlankInput, string> = {
  words: 'editor.blanks.words',
  letters: 'editor.blanks.letters',
  number: 'editor.blanks.number',
};
const LIMIT_TEXTS: Record<BlankInput, string> = {
  words: 'editor.blanks.wordsHelp',
  letters: 'editor.blanks.lettersHelp',
  number: 'editor.blanks.numberHelp',
};
const FIELDSET_CLASSES = 'flex flex-col gap-3 rounded-2xl border border-border p-4';

export function FillBlankForm({ activity, readOnly, onChange }: FillBlankFormProps) {
  const { t } = useTranslation();
  const { input, blanks, extra = [], image } = activity;

  function changeAnswer(blankId: string, answer: ItemLabel) {
    onChange({
      blanks: blanks.map((blank) => (blank.id === blankId ? { ...blank, answer } : blank)),
    });
  }

  function changeTile(index: number, label: ItemLabel) {
    onChange({ extra: extra.map((each, position) => (position === index ? label : each)) });
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        {t('editor.blanks.input')}
        <select
          className={INPUT_CLASSES}
          value={input}
          disabled={readOnly}
          onChange={(event) => onChange(changeInput(activity, event.target.value as BlankInput))}
        >
          {Object.entries(INPUT_TEXTS).map(([value, key]) => (
            <option key={value} value={value}>
              {t(key)}
            </option>
          ))}
        </select>
      </label>
      <p className="text-ink-soft">{t(LIMIT_TEXTS[input])}</p>
      <SentenceField activity={activity} readOnly={readOnly} onChange={onChange} />
      <ImagePathField
        label={t('editor.choice.image')}
        value={image}
        readOnly={readOnly}
        onChange={(next) => onChange({ image: next })}
      />
      {blanks.map(({ id, answer }, index) => {
        const number = index + 1;
        return (
          <fieldset key={id} className={FIELDSET_CLASSES}>
            <legend className="px-1 font-bold">{`${t('editor.blanks.blankNumber', { number })} {${id}}`}</legend>
            <ItemLabelField
              field={`blanks.${index}.answer`}
              label={t('editor.blanks.answer', { number })}
              value={answer}
              readOnly={readOnly}
              onChange={(next) => changeAnswer(id, next)}
            />
            {readOnly || blanks.length === 1 ? null : (
              <div>
                <Button
                  size="compact"
                  variant="ghost"
                  onClick={() => onChange(removeBlank(activity, id))}
                >
                  {t('editor.blanks.removeBlank', { number })}
                </Button>
              </div>
            )}
          </fieldset>
        );
      })}
      {extra.map((label, index) => {
        const number = index + 1;
        return (
          <fieldset key={index} className={FIELDSET_CLASSES}>
            <legend className="px-1 font-bold">{t('editor.blanks.tileNumber', { number })}</legend>
            <ItemLabelField
              field={`extra.${index}`}
              label={t('editor.blanks.tileText', { number })}
              value={label}
              readOnly={readOnly}
              onChange={(next) => changeTile(index, next)}
            />
            {readOnly ? null : (
              <div>
                <Button
                  size="compact"
                  variant="ghost"
                  onClick={() => onChange(removeTile(activity, index))}
                >
                  {t('editor.blanks.removeTile', { number })}
                </Button>
              </div>
            )}
          </fieldset>
        );
      })}
      {readOnly || input === 'number' ? null : (
        <div>
          <Button
            size="compact"
            variant="secondary"
            disabled={!canAddTile(activity)}
            onClick={() => onChange(addTile(activity))}
          >
            {t('editor.blanks.addTile')}
          </Button>
        </div>
      )}
    </div>
  );
}
