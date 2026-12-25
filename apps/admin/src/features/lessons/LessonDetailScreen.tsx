import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import { Notice } from '../../shared/ui/Notice';
import { LessonScene } from '../scenes/use/LessonScene';
import { useSession } from '../session/session';
import { canCreateDraft } from './lesson-actions';
import { useLesson } from './lesson-hooks';
import { createDraft } from './lessons-api';
import { StatusBadge } from './StatusBadge';

export function LessonDetailScreen() {
  const { lessonId = '' } = useParams();
  const { t } = useTranslation();
  const language = useLanguage();
  const navigate = useNavigate();
  const session = useSession();
  const role = session.status === 'signedIn' ? session.role : '';
  const [state] = useLesson(lessonId);
  const [errorKey, setErrorKey] = useState<string>();
  const [creating, setCreating] = useState(false);

  if (state.status === 'loading') return <p role="status">{t('lessons.loading')}</p>;
  if (state.status === 'failed') return <Notice tone="error">{t(state.errorKey)}</Notice>;

  const lesson = state.data;

  async function startDraft() {
    setCreating(true);
    setErrorKey(undefined);
    const result = await createDraft(lessonId);
    setCreating(false);
    if (result.ok) navigate(`/lessons/${lessonId}/versions/${result.data.version}`);
    else setErrorKey(result.errorKey);
  }

  return (
    <section className="mx-auto flex max-w-6xl flex-col items-start gap-4">
      <Link className="inline-flex min-h-11 items-center underline" to="/lessons">
        {t('lessons.backToList')}
      </Link>
      <h1 className="font-heading text-2xl font-semibold">{localize(lesson.title, language)}</h1>
      <p className="text-ink-soft">
        {t('lessons.publishedVersion')}:{' '}
        {lesson.currentPublishedVersion ?? t('lessons.notPublished')}
      </p>

      {canCreateDraft(role) ? (
        <Button size="compact" onClick={() => void startDraft()} disabled={creating}>
          {t('lessons.newDraft')}
        </Button>
      ) : null}
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}

      {lesson.versions.length === 0 ? (
        <p className="text-ink-soft">{t('lessons.noVersions')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {lesson.versions.map((version) => (
            <li key={version.version} className="flex flex-wrap items-center gap-4">
              <Link
                className="inline-flex min-h-11 items-center underline"
                to={`/lessons/${lessonId}/versions/${version.version}`}
              >
                {t('lessons.versionLabel', { version: version.version })}
              </Link>
              <StatusBadge status={version.status} />
            </li>
          ))}
        </ul>
      )}
      {role === 'admin' ? <LessonScene lessonId={lesson.id} /> : null}
    </section>
  );
}
