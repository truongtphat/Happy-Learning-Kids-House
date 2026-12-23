import {
  type Catalog,
  findIsland,
  firstUnfinishedLesson,
  islandLessons,
  islandPaths,
  type LessonRef,
} from '@dreamylearn/lesson-schema';
import { Button, Icon, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';

import { localize } from '../../shared/i18n/localize';
import { ISLAND_ART } from '../../shared/ui/art';
import { ArtImage } from '../../shared/ui/ArtImage';
import { useAccessGuard } from '../access';
import { contentLanguage } from '../audio';
import { NextLessonBar } from '../next-lesson';
import { useCatalog } from '../packs';
import { useLessonProgress } from '../progress';
import { useTimeUpRedirect } from '../time-limit';
import { islandStars } from '../world-map/island-stars';
import { choosePath, pathLanguage } from './choose-path';
import { PATH_PARAMETER } from './island-address';
import { LessonPath } from './LessonPath';
import { PathSwitch } from './PathSwitch';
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
  const paths = liveIsland ? islandPaths(liveIsland) : [];
  const [parameters, setParameters] = useSearchParams();
  const path = choosePath(paths, parameters.get(PATH_PARAMETER), progress);
  const taughtLanguage = contentLanguage(islandId ?? '', uiLanguage, path?.contentLanguage);
  // Only with the progress, so Nunu never stands on one stone first and then jumps to another.
  const next: LessonRef | undefined =
    path && progressReady
      ? (firstUnfinishedLesson(path, (lessonId) => Boolean(progress[lessonId]?.completedAt)) ??
        islandLessons(path)[0])
      : undefined;

  useEffect(() => {
    if (!catalogValue || !next) return;
    void prefetchLessons(lessonsToPrefetch(catalogValue, next), taughtLanguage, uiLanguage);
  }, [catalogValue, next, taughtLanguage, uiLanguage]);

  const backTopBar = (
    <TopBar backLabel={t('nav.map')} backIcon="map" onBack={() => navigate('/map')} />
  );

  if (catalog.status === 'loading') {
    return <ScreenFrame topBar={backTopBar}>{null}</ScreenFrame>;
  }

  if (!liveIsland || !path) {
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

  const stars = islandStars(liveIsland, progress);
  return (
    <div className="grid h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] grid-rows-[clamp(9.5rem,27dvh,21rem)_minmax(0,1fr)] bg-paper beside:grid-cols-[38%_minmax(0,1fr)] beside:grid-rows-1">
      <div className="relative min-h-0">
        <ArtImage
          art={ISLAND_ART[liveIsland.id]}
          alt=""
          sizes="(min-width: 900px) 60vw, 100vw"
          priority
          className="absolute inset-0 h-full w-full object-cover object-[center_62%]"
        />
        <Button
          variant="secondary"
          icon={<Icon name="map" />}
          className="absolute left-4 top-4"
          onClick={() => navigate('/map')}
        >
          {t('nav.map')}
        </Button>
      </div>
      <div className="relative -mt-6 flex min-h-0 flex-col rounded-t-[24px] bg-paper beside:mt-0 beside:rounded-none">
        <main className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 sm:px-7">
          <header className="flex items-center justify-between gap-4 px-2 pb-2 pt-4 md:pt-6">
            <h1 className="font-heading text-3xl font-semibold leading-tight md:text-4xl">
              {t(`islands.${liveIsland.id}`)}
            </h1>
            <p className="flex items-center gap-1.5 font-heading text-2xl font-semibold">
              <Icon name="star" size={30} className="text-reward" />
              <span aria-hidden="true">{stars}</span>
              <span className="sr-only">{t('map.stars', { count: stars })}</span>
            </p>
          </header>
          {paths.length > 1 && progressReady ? (
            <PathSwitch
              languages={paths.map(pathLanguage)}
              current={pathLanguage(path)}
              onChange={(language) =>
                setParameters({ [PATH_PARAMETER]: language }, { replace: true })
              }
            />
          ) : null}
          {/* With two paths the progress decides which one; showing the other first would jump. */}
          {paths.length === 1 || progressReady ? (
            <LessonPath
              island={path}
              progress={progress}
              nextLessonId={next?.lessonId}
              language={uiLanguage}
              onOpen={(lessonId) => navigate(`/lesson/${lessonId}`)}
            />
          ) : null}
        </main>
        {/* The height is kept free from the start, so the path does not move when the bar arrives. */}
        <div className="relative min-h-27 short:min-h-22">
          {next ? (
            <NextLessonBar
              lessonTitle={localize(next.title, uiLanguage)}
              onPlay={() => navigate(`/lesson/${next.lessonId}`)}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
