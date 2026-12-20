import { useTranslation } from 'react-i18next';

import type { ChildProfile } from './children-api';

type ChildSelectProps = {
  children: ChildProfile[];
  value?: string;
  onChange: (id: string) => void;
};

export function ChildSelect({ children, value, onChange }: ChildSelectProps) {
  const { t } = useTranslation();

  return (
    <label className="flex flex-col gap-2 text-lg">
      {t('parentTabs.pickChild')}
      <select
        className="min-h-14 rounded-xl border px-3 text-lg"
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
