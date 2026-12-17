import type { DragMatchActivity, DragPair } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import type { ActivityFormProps } from '../../activity-forms';
import { ItemFields } from './ItemFields';
import { addPair, MAX_PAIRS, MIN_PAIRS, removePair } from './pair-ops';

interface DragMatchFormProps {
  activity: DragMatchActivity;
  readOnly: boolean;
  onChange: ActivityFormProps['onChange'];
}

export function DragMatchForm({ activity, readOnly, onChange }: DragMatchFormProps) {
  const { t } = useTranslation();
  const pairs = activity.pairs;

  function updatePair(id: string, patch: Partial<DragPair>) {
    onChange({ pairs: pairs.map((pair) => (pair.id === id ? { ...pair, ...patch } : pair)) });
  }

  return (
    <div className="flex flex-col gap-4">
      <h4 className="font-heading text-lg">{t('editor.pairs.heading')}</h4>
      {pairs.map((pair, index) => {
        const number = index + 1;
        return (
          <fieldset
            key={pair.id}
            className="flex flex-col gap-3 rounded-md border border-border p-3"
          >
            <legend className="px-1 text-base font-semibold">
              {t('editor.pairs.pairNumber', { number })}
            </legend>
            <span className="text-sm text-ink-soft">
              {t('editor.pairs.idLabel', { id: pair.id })}
            </span>
            <ItemFields
              label={t('editor.pairs.itemLabel', { number })}
              value={pair.item}
              readOnly={readOnly}
              onChange={(item) => updatePair(pair.id, { item })}
            />
            <ItemFields
              label={t('editor.pairs.targetLabel', { number })}
              value={pair.target}
              readOnly={readOnly}
              onChange={(target) => updatePair(pair.id, { target })}
            />
            {readOnly ? null : (
              <div>
                <Button
                  variant="ghost"
                  disabled={pairs.length <= MIN_PAIRS}
                  onClick={() => onChange({ pairs: removePair(pairs, pair.id) })}
                >
                  {t('editor.pairs.remove', { number })}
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
            disabled={pairs.length >= MAX_PAIRS}
            onClick={() => onChange({ pairs: addPair(pairs) })}
          >
            {t('editor.pairs.add')}
          </Button>
          <span className="text-sm text-ink-soft">{t('editor.pairs.limitHelp')}</span>
        </div>
      )}
    </div>
  );
}
