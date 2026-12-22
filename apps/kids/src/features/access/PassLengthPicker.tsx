import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { toLocalDate } from '../../shared/date/local-date';
import { ADULT_INPUT } from '../../shared/ui/adult-input';
import { endOfDay, type PassChoice, type PassLength } from './access-state';

type PassLengthPickerProps = {
  lengths: PassLength[];
  maxDays: number;
  choice: PassChoice;
  onChange: (choice: PassChoice) => void;
};

export function PassLengthPicker({ lengths, maxDays, choice, onChange }: PassLengthPickerProps) {
  const { t } = useTranslation();
  const groupName = useId();
  const now = new Date();

  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-2 text-lg">{t('access.lengthLabel')}</legend>
      {lengths.map((length) => (
        <label key={length} className="flex min-h-14 items-center gap-3 text-lg">
          <input
            type="radio"
            name={groupName}
            className="size-6 accent-primary"
            checked={choice.length === length}
            onChange={() => onChange({ ...choice, length })}
          />
          {t(`access.lengths.${length}`)}
        </label>
      ))}
      {choice.length === 'date' ? (
        <label className="flex flex-col gap-2">
          {t('access.lastDay')}
          <input
            type="date"
            className={ADULT_INPUT}
            min={toLocalDate(now)}
            max={toLocalDate(endOfDay(now, maxDays))}
            value={choice.date}
            onChange={(event) => onChange({ ...choice, date: event.target.value })}
          />
        </label>
      ) : null}
    </fieldset>
  );
}
