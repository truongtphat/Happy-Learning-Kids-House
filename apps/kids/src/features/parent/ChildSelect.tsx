import { useTranslation } from 'react-i18next';

import { ADULT_INPUT } from '../../shared/ui/adult-input';
import type { ChildProfile } from './children-api';

type ChildSelectProps = {
  children: ChildProfile[];
  value?: string;
  onChange: (id: string) => void;
};

export function ChildSelect({ children, value, onChange }: ChildSelectProps) {
  const { t } = useTranslation();

  return (
    <label className="flex max-w-xl flex-wrap items-center gap-x-4 gap-y-1.5">
      {t('parentTabs.pickChild')}
      <select
        className={`${ADULT_INPUT} sm:w-auto sm:flex-1`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children.map((child) => (
          <option key={child.id} value={child.id}>
            {child.nickname}
          </option>
        ))}
      </select>
    </label>
  );
}
