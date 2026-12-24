import { ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';

import { DEMO_LESSON_IDS, useAccessGuard } from '../access';
import { ViewNotLoadedError } from '../activities/views';
import { islandAddress } from '../island/island-address';
import { isFromPath, lessonInPathAddress, PATH_ADDRESS } from '../my-path';
import { NewerAppNeededError, useLoad } from '../packs';
import { useTimeUpRedirect } from '../time-limit';
import { LessonLoadError } from './LessonLoadError';
import { LessonRun } from './LessonRun';
import { loadLessonById } from './load-lesson';
import { NewerAppNeeded } from './NewerAppNeeded';

export function LessonPlayerScreen() {
  const { lessonId = '' } = useParams();
  // The key runs the access and time checks again when the next lesson opens.
  return <LessonPlayer key={lessonId} lessonId={lessonId} />;
}

function LessonPlayer({ lessonId }: { lessonId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [parameters] = useSearchParams();
  const fromPath = isFromPath(parameters);
  useTimeUpRedirect();
  const access = useAccessGuard({ allowDemo: DEMO_LESSON_IDS.includes(lessonId) });
  const lesson = useLoad(lessonId, loadLessonById);

  // Wait for the access check too, so a locked lesson never starts for a moment.
  if (lesson.status === 'loading' || access === undefined) {
    return (
      <ScreenFrame topBar={<TopBar backLabel={t('nav.back')} onBack={() => navigate(-1)} />}>
        <p role="status" className="text-center text-xl text-ink-soft">
          {t('lesson.loading')}
        </p>
      </ScreenFrame>
    );
  }

  if (lesson.status === 'error') {
    if (lesson.error instanceof NewerAppNeededError) {
      return <NewerAppNeeded onBackToMap={() => navigate('/map')} />;
    }
    return (
      <LessonLoadError
        canRestart={lesson.error instanceof ViewNotLoadedError}
        onBackToMap={() => navigate('/map')}
      />
    );
  }

  return (
    <LessonRun
      key={lesson.value.lessonRef.lessonId}
      {...lesson.value}
      persistProgress={access === 'open'}
      onNextLesson={
        access === 'open'
          ? (nextId) =>
              navigate(fromPath ? lessonInPathAddress(nextId) : `/lesson/${nextId}`, {
                replace: true,
              })
          : undefined
      }
      fromPath={fromPath}
      onExit={() => {
        if (access === 'demo') navigate('/try');
        else navigate(fromPath ? PATH_ADDRESS : islandAddress(lesson.value.pack));
      }}
    />
  );
}
