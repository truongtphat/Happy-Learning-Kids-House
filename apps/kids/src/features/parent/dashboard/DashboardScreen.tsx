import { useLanguage } from '@dreamylearn/language/i18n';
import { Button } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useCatalog } from '../../packs';
import { AccessSummary } from '../access/AccessSummary';
import type { ChildProfile } from '../children-api';
import { Panel } from '../shared/Panel';
import { PanelColumns } from '../shared/PanelColumns';
import { ArtWeek } from './ArtWeek';
import { lessonTitles } from './lesson-titles';
import { LessonRecord } from './LessonRecord';
import { PathProgress } from './PathProgress';
import { lastWeek } from './play-weeks';
import { PlayDaysChart } from './PlayDaysChart';
import { PlayWeeks } from './PlayWeeks';
import { SkillList } from './SkillList';
import { type ChildSummary, getChildSummary } from './summary-api';
import { totalMinutes } from './summary-format';

type DashboardScreenProps = { child: ChildProfile };

type DashboardView = { status: 'error' } | { status: 'ready'; summary: ChildSummary };

type DashboardResult = { requestKey: string; view: DashboardView };

export function DashboardScreen({ child }: DashboardScreenProps) {
  const { t } = useTranslation();
  const catalog = useCatalog();
  const titles = lessonTitles(
    catalog.status === 'ready' ? catalog.value : undefined,
    useLanguage(),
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
        <Button size="sm" variant="secondary" onClick={() => setAttempt((count) => count + 1)}>
          {t('common.retry')}
        </Button>
      </div>
    );
  }

  const { summary } = state;
  const chartDays = lastWeek(summary.playDays);
  const weekMinutes = totalMinutes(chartDays);
  const totalCards = [
    { label: t('dashboard.lessons'), value: summary.totals.lessonsCompleted },
    { label: t('dashboard.stars'), value: summary.totals.stars },
    { label: t('dashboard.last7'), value: t('dashboard.minutes', { count: weekMinutes }) },
  ];

  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-heading text-2xl font-semibold md:text-3xl">
        {t('dashboard.title', { nickname: child.nickname })}
      </h2>

      <PanelColumns
        left={
          <>
            <Panel>
              <dl className="grid grid-cols-[1fr_1fr_auto] gap-3 sm:grid-cols-3">
                {totalCards.map((card) => (
                  <div key={card.label} className="flex flex-col-reverse justify-end">
                    <dt className="text-base leading-snug text-ink-soft">{card.label}</dt>
                    <dd className="whitespace-nowrap font-heading text-2xl font-semibold leading-tight sm:text-3xl md:text-4xl">
                      {card.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Panel>
            <Panel title={t('dashboard.chartLabel')}>
              <PlayDaysChart days={chartDays} />
            </Panel>
            <Panel title={t('dashboard.last4Weeks')}>
              <PlayWeeks days={summary.playDays} />
            </Panel>
            <Panel>
              <AccessSummary key={child.id} child={child} />
            </Panel>
          </>
        }
        right={
          <>
            {summary.path ? (
              <Panel title={t('paths.title')}>
                <PathProgress path={summary.path} />
              </Panel>
            ) : null}
            <Panel title={t('dashboard.skills')}>
              <SkillList skills={summary.skills} />
            </Panel>
            <Panel title={t('record.lessons')}>
              <LessonRecord key={child.id} childId={child.id} titles={titles} />
            </Panel>
            <ArtWeek days={summary.playDays} />
          </>
        }
      />
    </div>
  );
}
