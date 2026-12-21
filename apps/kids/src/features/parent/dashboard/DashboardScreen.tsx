import { Button } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { Language } from '../../../shared/i18n/i18n';
import { useCatalog } from '../../packs';
import type { ChildProfile } from '../children-api';
import { lessonTitles } from './lesson-titles';
import { PlayDaysChart } from './PlayDaysChart';
import { type ChildSummary, getChildSummary } from './summary-api';

type DashboardScreenProps = { child: ChildProfile };

type DashboardView = { status: 'error' } | { status: 'ready'; summary: ChildSummary };

type DashboardResult = { requestKey: string; view: DashboardView };

export function DashboardScreen({ child }: DashboardScreenProps) {
  const { t, i18n } = useTranslation();
  const catalog = useCatalog();
  const titles = lessonTitles(
    catalog.status === 'ready' ? catalog.value : undefined,
    i18n.language === 'vi' ? 'vi' : ('en' satisfies Language),
  );
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<DashboardResult>();
  const requestKey = `${child.id}:${attempt}`;

  useEffect(() => {
    let active = true;
    void getChildSummary(child.id).then((reply) => {
      if (!active) return;
      const view: DashboardView = reply.ok
        ? { status: 'ready', summary: reply.data }
        : { status: 'error' };
      setResult({ requestKey, view });
    });
    return () => {
      active = false;
    };
  }, [child.id, requestKey]);

  const state: DashboardView | { status: 'loading' } =
    result?.requestKey === requestKey ? result.view : { status: 'loading' };

  if (state.status === 'loading') return <p>{t('dashboard.loading')}</p>;

  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-start gap-4">
        <p>{t('dashboard.loadError')}</p>
        <Button variant="secondary" onClick={() => setAttempt((count) => count + 1)}>
          {t('common.retry')}
        </Button>
      </div>
    );
  }

  const { summary } = state;
  const totalCards = [
    { label: t('dashboard.lessons'), value: summary.totals.lessonsCompleted },
    { label: t('dashboard.stars'), value: summary.totals.stars },
    { label: t('dashboard.tries'), value: summary.totals.attempts },
  ];

  return (
    <div className="flex flex-col gap-6">
      <h2 className="font-heading text-2xl">
        {t('dashboard.title', { nickname: child.nickname })}
      </h2>

      <section className="flex flex-col gap-2">
        <h3 className="font-heading text-xl">{t('dashboard.last7')}</h3>
        <PlayDaysChart days={summary.playDays} />
      </section>

      <ul className="grid grid-cols-3 gap-3">
        {totalCards.map((card) => (
          <li
            key={card.label}
            className="flex flex-col items-center rounded-[var(--radius-card)] bg-surface-muted p-4"
          >
            <span className="font-heading text-2xl">{card.value}</span>
            <span>{card.label}</span>
          </li>
        ))}
      </ul>

      <section className="flex flex-col gap-2">
        <h3 className="font-heading text-xl">{t('dashboard.skills')}</h3>
        {summary.skills.length === 0 ? (
          <p>{t('dashboard.skillsEmpty')}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {summary.skills.map((skill) => {
              const done = Number(skill.lessonsCompleted);
              const total = Number(skill.lessonsTotal);
              const percent = total > 0 ? Math.round((100 * done) / total) : 0;
              return (
                <li key={`${skill.framework}-${skill.code}`} className="flex flex-col gap-1">
                  <span>{t(`curriculum.${skill.code}`, { defaultValue: skill.code })}</span>
                  <span>{t('dashboard.skillProgress', { done, total })}</span>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div className="h-full bg-primary-soft" style={{ width: `${percent}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="font-heading text-xl">{t('dashboard.recent')}</h3>
        {summary.recent.length === 0 ? (
          <p>{t('dashboard.recentEmpty')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {summary.recent.map((lesson) => (
              <li
                key={`${lesson.lessonId}-${lesson.completedAt}`}
                className="flex justify-between gap-4"
              >
                <span>{titles.get(lesson.lessonId) ?? lesson.lessonId}</span>
                <span>{t('dashboard.recentStars', { count: Number(lesson.stars) })}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
