import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useParams } from 'react-router';

import { useLoadable } from '../../shared/api/use-loadable';
import { Notice } from '../../shared/ui/Notice';
import type { LessonDraft } from '../editor/draft-ops';
import { getVersion, type LessonVersion } from '../lessons/lessons-api';
import { ReviewDetails } from '../lessons/review/ReviewDetails';
import { LivePreview } from '../preview/LivePreview';
import { createPictureLoader } from '../preview/preview-pictures';
import { useSession } from '../session/session';
import { MadeWith } from './MadeWith';

/** Contributors look at their own lesson here; staff decide in the editor. */
export function InboxLessonScreen() {
  const { lessonId = '', version = '' } = useParams();
  const session = useSession();
  if (session.status === 'signedIn' && session.role !== 'contributor') {
    return <Navigate to={`/lessons/${lessonId}/versions/${version}`} replace />;
  }
  return <OwnLesson lessonId={lessonId} versionNumber={Number(version)} />;
}

function OwnLesson({ lessonId, versionNumber }: { lessonId: string; versionNumber: number }) {
  const { t } = useTranslation();
  const [state] = useLoadable(
    useCallback(() => getVersion(lessonId, versionNumber), [lessonId, versionNumber]),
  );
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <Link to="/inbox" className="inline-flex min-h-11 items-center self-start underline">
        {t('inbox.back')}
      </Link>
      {state.status === 'loading' ? <p role="status">{t('nav.loading')}</p> : null}
      {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
      {state.status === 'ready' ? <OpenedLesson lessonId={lessonId} version={state.data} /> : null}
    </div>
  );
}

function OpenedLesson({ lessonId, version }: { lessonId: string; version: LessonVersion }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [loadPictures] = useState(() => createPictureLoader(version.pictures));
  const kidsOrigin = import.meta.env.VITE_KIDS_ORIGIN ?? '';
  const content = version.content as LessonDraft;

  return (
    <>
      <header>
        <h1 className="font-heading text-2xl font-semibold break-words">
          {content.objective ? localize(content.objective, language) : t('inbox.kinds.lesson')}
        </h1>
        <p className="text-ink-soft">
          {t('lessons.versionLabel', { version: version.version })} ·{' '}
          {t(`inbox.states.${version.status}`)}
        </p>
        <p className="text-ink-soft">
          <MadeWith tool={version.madeWith} />
        </p>
      </header>
      {version.reviewNote ? (
        <Notice tone="warning">{t('inbox.noteForYou', { note: version.reviewNote })}</Notice>
      ) : null}
      <ReviewDetails lessonId={lessonId} version={version} content={content} />
      {kidsOrigin ? (
        <LivePreview kidsOrigin={kidsOrigin} content={content} loadPictures={loadPictures} />
      ) : null}
    </>
  );
}
