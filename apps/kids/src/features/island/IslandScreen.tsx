import {
  type Catalog,
  findIsland,
  firstUnfinishedLesson,
  islandLessons,
  type LessonRef,
} from '@dreamylearn/lesson-schema';
import { Button, Icon, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';

import { ISLAND_ART } from '../../shared/ui/art';
import { ArtImage } from '../../shared/ui/ArtImage';
import { useAccessGuard } from '../access';
import { useCatalog } from '../packs';
import { useLessonProgress } from '../progress';
import { useTimeUpRedirect } from '../time-limit';
import { LessonPath } from './LessonPath';
import { lessonsToPrefetch, prefetchLessons } from './prefetch-next';

export function IslandScreen() {
  const { t, i18n } = useTranslation();
  useAccessGuard();
  useTimeUpRedirect();
  const navigate = useNavigate();
  const { islandId } = useParams();
  const catalog = useCatalog();
  const { progress, ready: progressReady } = useLessonProgress();
  const uiLanguage = i18n.language === 'vi' ? 'vi' : 'en';

  const catalogValue: Catalog | undefined = catalog.status === 'ready' ? catalog.value : undefined;
  const island = catalogValue ? findIsland(catalogValue, islandId ?? '') : undefined;
  const liveIsland = island?.status === 'live' ? island : undefined;
  const next: LessonRef | undefined = liveIsland
    ? (firstUnfinishedLesson(liveIsland, (lessonId) => Boolean(progress[lessonId]?.completedAt)) ??
      islandLessons(liveIsland)[0])
    : undefined;

  useEffect(() => {
    if (!progressReady || !catalogValue || !liveIsland || !next) return;
    void prefetchLessons(lessonsToPrefetch(catalogValue, next), liveIsland.id, uiLanguage);
  }, [progressReady, catalogValue, liveIsland, next, uiLanguage]);

  const backTopBar = (
    <TopBar
      backLabel={t('nav.back')}
      onBack={() => navigate(-1)}
      homeLabel={t('nav.home')}
      onHome={() => navigate('/map')}
    />
  );

  if (catalog.status === 'loading') {
    return <ScreenFrame topBar={backTopBar}>{null}</ScreenFrame>;
  }

  if (!liveIsland) {
    return (
      <ScreenFrame topBar={backTopBar}>
        <p className="text-xl md:text-2xl">{t('island.notFound')}</p>
        <div className="flex justify-center">
          <Button size="lg" icon={<Icon name="map" />} onClick={() => navigate('/map')}>
            {t('common.backToMap')}
          </Button>
        </div>
      </ScreenFrame>
    );
  }

  return (
    <ScreenFrame
      topBar={
        <TopBar
          title={t(`islands.${liveIsland.id}`)}
          backLabel={t('nav.back')}
          onBack={() => navigate(-1)}
          homeLabel={t('nav.home')}
          onHome={() => navigate('/map')}
        />
      }
      actionBar={
        next ? (
          <Button
            size="lg"
            icon={<Icon name="play" />}
            onClick={() => navigate(`/lesson/${next.lessonId}`)}
          >
            {t('island.play')}
          </Button>
        ) : null
      }
    >
      <ArtImage
        art={ISLAND_ART[liveIsland.id]}
        alt=""
        sizes="(min-width: 768px) 288px, 60vw"
        priority
        className="mx-auto h-56 w-auto md:h-72"
      />
      <LessonPath
        island={liveIsland}
        progress={progress}
        nextLessonId={next?.lessonId}
        language={uiLanguage}
        onOpen={(lessonId) => navigate(`/lesson/${lessonId}`)}
      />
    </ScreenFrame>
  );
}
