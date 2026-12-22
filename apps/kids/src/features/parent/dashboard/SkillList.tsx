import { useTranslation } from 'react-i18next';

import type { ChildSummary } from './summary-api';

export function SkillList({ skills }: { skills: ChildSummary['skills'] }) {
  const { t } = useTranslation();
  if (skills.length === 0) return <p>{t('dashboard.skillsEmpty')}</p>;

  return (
    <ul className="flex flex-col gap-4">
      {skills.map((skill) => {
        const done = Number(skill.lessonsCompleted);
        const total = Number(skill.lessonsTotal);
        const percent = total > 0 ? Math.round((100 * done) / total) : 0;
        return (
          <li key={`${skill.framework}-${skill.code}`} className="flex flex-col gap-1.5">
            <span className="leading-snug">
              {t(`curriculum.${skill.code}`, { defaultValue: skill.code })}
            </span>
            <span className="text-base text-ink-soft">
              {t('dashboard.skillProgress', { done, total })}
            </span>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
