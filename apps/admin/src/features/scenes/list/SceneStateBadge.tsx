import { Icon, ToolIcon } from '@dreamylearn/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

// Icon and label together, so the state never relies on colour alone.
const LOOKS: Record<string, { icon: ReactNode; className: string }> = {
  draft: { icon: <ToolIcon name="pencil" size={18} />, className: 'bg-surface-muted' },
  published: { icon: <Icon name="check" size={18} />, className: 'bg-success-soft' },
  changed: { icon: <ToolIcon name="clock" size={18} />, className: 'bg-primary-soft' },
  archived: { icon: <ToolIcon name="close" size={18} />, className: 'bg-surface-muted' },
};

export function SceneStateBadge({ state }: { state: string }) {
  const { t } = useTranslation();
  const look = LOOKS[state];
  return (
    <span
      className={`inline-flex items-center gap-2 self-start rounded-full py-1 pr-3 pl-2 font-bold ${look?.className ?? 'bg-surface-muted'}`}
    >
      {look?.icon}
      {t(`scenes.state.${state}`)}
    </span>
  );
}
