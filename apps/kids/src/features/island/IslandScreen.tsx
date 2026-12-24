import { useLanguage } from '@dreamylearn/language/i18n';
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

import { ISLAND_ART } from '../../shared/ui/art';
import { useAccessGuard } from '../access';
import { contentLanguage } from '../audio';
import { isDoneForNow } from '../next-lesson';
import { useCatalog } from '../packs';
import { useLessonProgress } from '../progress';
import { useTimeUpRedirect } from '../time-limit';
import { islandStars } from '../world-map/island-stars';
import { choosePath, pathLanguage } from './choose-path';
import { PATH_PARAMETER } from './island-address';
import { PathScreen } from './PathScreen';
import { PathSwitch } from './PathSwitch';
import { lessonsToPrefetch, prefetchLessons, prefetchScenes } from './prefetch-next';

export function IslandScreen() {
  const { t } = useTranslation();
  useAccessGuard();
  useTimeUpRedirect();
  const navigate = useNavigate();
  const { islandId } = useParams();
  const catalog = useCatalog();
  const { progress, ready: progressReady } = useLessonProgress();
  const uiLanguage = useLanguage();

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
      ? (firstUnfinishedLesson(path, (lessonId) => isDoneForNow(progress, lessonId)) ??
        islandLessons(path)[0])
      : undefined;

  useEffect(() => {
    if (!catalogValue || !next) return;
    const upcoming = lessonsToPrefetch(catalogValue, next);
    void prefetchLessons(upcoming, taughtLanguage).then(() =>
      prefetchScenes(catalogValue, upcoming),
    );
  }, [catalogValue, next, taughtLanguage]);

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

  return (
    <PathScreen
      art={ISLAND_ART[liveIsland.id]}
      title={t(`islands.${liveIsland.id}`)}
      stars={islandStars(liveIsland, progress)}
      // With two paths the progress decides which one; showing the other first would jump.
      levels={paths.length === 1 || progressReady ? path.levels : undefined}
      progress={progress}
      next={next}
      language={uiLanguage}
      pathSwitch={
        paths.length > 1 && progressReady ? (
          <PathSwitch
            languages={paths.map(pathLanguage)}
            current={pathLanguage(path)}
            onChange={(language) =>
              setParameters({ [PATH_PARAMETER]: language }, { replace: true })
            }
          />
        ) : null
      }
      onBack={() => navigate('/map')}
      onOpen={(lessonId) => navigate(`/lesson/${lessonId}`)}
    />
  );
}
