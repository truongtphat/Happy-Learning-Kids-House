import { type ReactNode, useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../../shared/api/use-loadable';
import { Notice } from '../../../shared/ui/Notice';
import type { LessonDraft } from '../../editor/draft-ops';
import { PictureOrigins } from '../../media/PictureOrigins';
import { getVersion, type LessonVersion } from '../lessons-api';
import { AllTexts } from './AllTexts';
import { lessonChanges } from './lesson-diff';
import { LessonChangeList } from './LessonChangeList';

type ReviewDetailsProps = { lessonId: string; version: LessonVersion; content: LessonDraft };

/** What a quick play does not show: all texts, right answers, and what is different for children. */
export function ReviewDetails({ lessonId, version, content }: ReviewDetailsProps) {
  const { t } = useTranslation();
  const published = Number(version.publishedVersion ?? 0);

  return (
    <div className="flex flex-col gap-2">
      <PictureOrigins pictures={version.pictures} />
      {published > 0 && published !== Number(version.version) ? (
        <Fold title={t('review.changesSince', { version: published })}>
          <ChangesSince lessonId={lessonId} published={published} content={content} />
        </Fold>
      ) : null}
      <Fold title={t('review.allTexts')}>
        <AllTexts content={content} />
      </Fold>
    </div>
  );
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="rounded-xl border border-border bg-card px-4 py-2">
      <summary className="min-h-11 cursor-pointer content-center font-bold focus-visible:outline-3 focus-visible:outline-primary">
        {title}
      </summary>
      {/* `relative` keeps the hidden labels inside, which would else make the page longer. */}
      <div className="relative max-h-[60dvh] overflow-y-auto pb-3">{children}</div>
    </details>
  );
}

type ChangesSinceProps = { lessonId: string; published: number; content: LessonDraft };

function ChangesSince({ lessonId, published, content }: ChangesSinceProps) {
  const { t } = useTranslation();
  const [state] = useLoadable(
    useCallback(() => getVersion(lessonId, published), [lessonId, published]),
  );
  if (state.status === 'loading') return <p role="status">{t('lessons.loading')}</p>;
  if (state.status === 'failed') return <Notice tone="error">{t(state.errorKey)}</Notice>;
  return <LessonChangeList changes={lessonChanges(state.data.content as LessonDraft, content)} />;
}
