import { useTranslation } from 'react-i18next';

// Icon and label together, so the status never relies on colour alone.
const STATUS_ICONS: Record<string, string> = {
  draft: '✎',
  in_review: '◐',
  published: '✓',
  archived: '■',
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-2 rounded-md border border-border px-2 py-1 text-base">
      <span aria-hidden="true">{STATUS_ICONS[status] ?? '?'}</span>
      <span>{t(`lessons.status.${status}`)}</span>
    </span>
  );
}
