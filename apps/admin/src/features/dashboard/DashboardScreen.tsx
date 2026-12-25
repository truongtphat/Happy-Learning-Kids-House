import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { useTranslation } from 'react-i18next';

import { LinkButton } from '../../shared/ui/LinkButton';
import { Notice } from '../../shared/ui/Notice';
import { Panel } from '../../shared/ui/Panel';
import { MadeWith } from '../inbox/MadeWith';
import { useOpenProposals } from '../inbox/use-open-proposals';
import { type LessonsForStaff, useLessonsForStaff } from '../lessons/lesson-hooks';
import { latestVersionPath } from '../lessons/lesson-next-step';
import type { LessonListItem } from '../lessons/lessons-api';
import { useSession } from '../session/session';
import {
  coverageByIsland,
  draftsToFinish,
  type IslandCoverage,
  lessonsToReview,
} from './home-tasks';

export function DashboardScreen() {
  const { t } = useTranslation();
  const [state] = useLessonsForStaff();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <h1 className="font-heading text-2xl font-semibold">{t('home.title')}</h1>
      {state.status === 'loading' ? <p role="status">{t('lessons.loading')}</p> : null}
      {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
      {state.status === 'ready' ? <HomePanels {...state.data} /> : null}
    </div>
  );
}

function HomePanels({ lessons, staffId }: LessonsForStaff) {
  const { t } = useTranslation();
  const proposals = useOpenProposals();
  const session = useSession();
  const viewer = { role: session.status === 'signedIn' ? session.role : '', staffId };
  const toReview = lessonsToReview(lessons, viewer);
  const drafts = draftsToFinish(lessons, viewer);
  const islands = coverageByIsland(lessons);

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
      <div className="flex flex-col gap-5">
        {toReview.length > 0 ? (
          <Panel title={`${t('home.waiting')} (${toReview.length})`}>
            <TaskList lessons={toReview} actionLabel={t('common.review')} primary />
          </Panel>
        ) : null}
        {drafts.length > 0 ? (
          <Panel title={`${t('home.drafts')} (${drafts.length})`}>
            <TaskList lessons={drafts} actionLabel={t('common.continue')} />
          </Panel>
        ) : null}
        {proposals > 0 ? (
          <Panel title={`${t('home.proposals')} (${proposals})`}>
            <LinkButton to="/inbox">{t('home.openInbox')}</LinkButton>
          </Panel>
        ) : null}
        {toReview.length + drafts.length + proposals === 0 ? (
          <Panel>
            <p>{t('home.nothing')}</p>
          </Panel>
        ) : null}
      </div>
      {islands.length > 0 ? (
        <Panel title={t('home.coverage')}>
          <ul className="flex flex-col gap-4">
            {islands.map((island) => (
              <CoverageRow key={island.slug} island={island} />
            ))}
          </ul>
        </Panel>
      ) : null}
    </div>
  );
}

type TaskListProps = { lessons: LessonListItem[]; actionLabel: string; primary?: boolean };

function TaskList({ lessons, actionLabel, primary = false }: TaskListProps) {
  const language = useLanguage();
  return (
    <ul>
      {lessons.map((lesson) => {
        const title = localize(lesson.title, language);
        return (
          <li
            key={lesson.id}
            className="flex items-center gap-4 border-t border-border py-3 last:pb-0"
          >
            <div className="min-w-0 flex-1">
              <p className="font-bold">{title}</p>
              <p className="text-ink-soft">
                {localize(lesson.islandName, language)} · {localize(lesson.levelTitle, language)}
              </p>
              <p className="text-ink-soft">
                <MadeWith tool={lesson.latestMadeWith} />
              </p>
            </div>
            <LinkButton
              variant={primary ? 'primary' : 'secondary'}
              to={latestVersionPath(lesson)}
              aria-label={`${actionLabel}: ${title}`}
            >
              {actionLabel}
            </LinkButton>
          </li>
        );
      })}
    </ul>
  );
}

function CoverageRow({ island }: { island: IslandCoverage }) {
  const language = useLanguage();
  return (
    <li>
      <p className="mb-1 flex justify-between gap-4">
        <span className="font-bold">{localize(island.name, language)}</span>
        <span>
          {island.live} / {island.total}
        </span>
      </p>
      <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
        <div
          className="h-full bg-primary"
          style={{ width: `${(island.live / island.total) * 100}%` }}
        />
      </div>
    </li>
  );
}
