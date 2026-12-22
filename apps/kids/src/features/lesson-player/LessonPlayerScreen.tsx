import { Button, Icon, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';

import { DEMO_LESSON_IDS, useAccessGuard } from '../access';
import { useLoad } from '../packs';
import { useTimeUpRedirect } from '../time-limit';
import { LessonRun } from './LessonRun';
import { loadLessonById } from './load-lesson';

export function LessonPlayerScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { lessonId } = useParams();
  useTimeUpRedirect();
  const access = useAccessGuard({ allowDemo: DEMO_LESSON_IDS.includes(lessonId ?? '') });
  const lesson = useLoad(lessonId ?? null, loadLessonById);

  const topBar = (
    <TopBar
      backLabel={t('nav.back')}
      onBack={() => navigate(-1)}
      homeLabel={t('nav.home')}
      onHome={() => navigate('/map')}
    />
  );

  // Wait for the access check too, so a locked lesson never starts for a moment.
  if (lesson.status === 'loading' || access === undefined) {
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
          <Button size="lg" icon={<Icon name="map" />} onClick={() => navigate('/map')}>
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
      persistProgress={access === 'open'}
      onExit={() => navigate(access === 'demo' ? '/try' : `/island/${lesson.value.pack.island}`)}
    />
  );
}
