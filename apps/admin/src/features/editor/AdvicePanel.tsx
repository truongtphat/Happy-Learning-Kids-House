import { useTranslation } from 'react-i18next';

import type { LessonDraft } from './draft-ops';
import { collectAdvice } from './lesson-advice';

export function AdvicePanel({ draft }: { draft: LessonDraft }) {
  const { t } = useTranslation();
  const advice = collectAdvice(draft);
  if (advice.length === 0) return null;

  return (
    <section
      aria-labelledby="editor-advice-heading"
      className="rounded-[var(--radius-card)] border border-border bg-card p-4"
    >
      <h2 id="editor-advice-heading" className="font-heading text-lg font-semibold">
        {t('editor.advice.title')}
      </h2>
      <ul>
        {advice.map(({ key, values }) => (
          <li key={`${key}-${values.number ?? ''}`}>{t(key, values)}</li>
        ))}
      </ul>
    </section>
  );
}
