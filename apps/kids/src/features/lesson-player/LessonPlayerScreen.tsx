import { Button, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';

import { useLoad } from '../packs';
import { useTimeUpRedirect } from '../time-limit';
import { LessonRun } from './LessonRun';
import { loadLessonById } from './load-lesson';

export function LessonPlayerScreen() {
  useTimeUpRedirect();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { lessonId } = useParams();
  const lesson = useLoad(lessonId ?? null, loadLessonById);

  const topBar = (
    <TopBar
      backLabel={t('nav.back')}
      onBack={() => navigate(-1)}
      homeLabel={t('nav.home')}
      onHome={() => navigate('/map')}
    />
  );

  if (lesson.status === 'loading') {
    return (
      <ScreenFrame topBar={topBar}>
        <p role="status" className="text-center text-xl text-ink-soft">
          {t('lesson.loading')}
        </p>
      </ScreenFrame>
    );
  }

  if (lesson.status === 'error') {
    return (
      <ScreenFrame
        topBar={topBar}
        actionBar={
          <Button size="lg" icon="←" onClick={() => navigate('/map')}>
            {t('common.backToMap')}
          </Button>
        }
      >
        <p className="text-center text-xl">{t('lesson.loadError')}</p>
      </ScreenFrame>
    );
  }

  return (
    <LessonRun
      key={lesson.value.lessonRef.lessonId}
      {...lesson.value}
      onExit={() => navigate(`/island/${lesson.value.pack.island}`)}
    />
  );
}
