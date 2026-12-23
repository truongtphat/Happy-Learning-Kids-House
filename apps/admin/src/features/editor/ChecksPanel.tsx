import { ToolIcon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import type { LessonCheck } from './lesson-checks';

type ChecksPanelProps = { checks: LessonCheck[]; onOpen?: (check: LessonCheck) => void };

export function ChecksPanel({ checks, onOpen }: ChecksPanelProps) {
  const { t } = useTranslation();
  if (checks.length === 0) return null;

  function describe({ text, activityIndex }: LessonCheck): string {
    const place =
      activityIndex === undefined
        ? t('editor.metadata.title')
        : t('editor.activities.item', { number: activityIndex + 1 });
    if ('schemaText' in text) return `${place} · ${text.schemaText}`;
    const field = text.fieldKey ? t(text.fieldKey, { ...text.values }) : undefined;
    return `${place} · ${t(text.key, { ...text.values, field })}`;
  }

  return (
    <section
      aria-labelledby="editor-checks-heading"
      className="rounded-[var(--radius-card)] bg-retry-soft p-4"
    >
      <h2
        id="editor-checks-heading"
        className="flex items-center gap-2 font-heading text-lg font-semibold"
      >
        <ToolIcon name="warn" size={20} />
        {t('editor.state.problems', { count: checks.length })}
      </h2>
      <ul className="max-h-56 overflow-y-auto">
        {checks.map((check) => {
          const text = describe(check);
          return (
            <li key={`${check.path}-${text}`}>
              {onOpen ? (
                <button
                  type="button"
                  className="min-h-11 text-left underline focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-primary"
                  onClick={() => onOpen(check)}
                >
                  {text}
                </button>
              ) : (
                text
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
