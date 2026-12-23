import { Icon, ToolIcon } from '@dreamylearn/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

type BadgeLook = { icon: ReactNode; className: string };

// Icon and label together, so the status never relies on colour alone.
const STATUS_LOOKS: Record<string, BadgeLook> = {
  draft: { icon: <ToolIcon name="pencil" size={18} />, className: 'bg-surface-muted' },
  in_review: { icon: <ToolIcon name="clock" size={18} />, className: 'bg-primary-soft' },
  published: { icon: <Icon name="check" size={18} />, className: 'bg-success-soft' },
  archived: { icon: <ToolIcon name="close" size={18} />, className: 'bg-surface-muted' },
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const look = STATUS_LOOKS[status];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full py-1 pr-3 pl-2 font-bold whitespace-nowrap ${look?.className ?? 'bg-surface-muted'}`}
    >
      {look?.icon}
      {t(`lessons.status.${status}`)}
    </span>
  );
}
