import { useLanguage } from '@dreamylearn/language/i18n';
import type { Catalog } from '@dreamylearn/lesson-schema';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';

import { WORLD_MAP_ART } from '../../shared/ui/art';
import { useAccessGuard } from '../access';
import { contentLanguage } from '../audio';
import { PathScreen } from '../island/PathScreen';
import { prefetchLessons, prefetchScenes } from '../island/prefetch-next';
import { useCatalog } from '../packs';
import { useLessonProgress } from '../progress';
import { useTimeUpRedirect } from '../time-limit';
import { lessonInPathAddress } from './path-address';
import { pathLessons, pathStars, playableFirst, unfinishedInPath } from './path-lessons';
import { useActivePath } from './use-active-path';

const PREFETCH_COUNT = 2;

export function MyPathScreen() {
  const { t } = useTranslation();
  useAccessGuard();
  useTimeUpRedirect();
  const navigate = useNavigate();
  const catalog = useCatalog();
  const { path, ready: pathReady } = useActivePath();
  const { progress, ready: progressReady } = useLessonProgress();
  const uiLanguage = useLanguage();
  const catalogValue: Catalog | undefined = catalog.status === 'ready' ? catalog.value : undefined;

  useEffect(() => {
    if (!catalogValue || !path || !progressReady) return;
    const upcoming = unfinishedInPath(pathLessons(catalogValue, path.lessonIds), progress);
    void (async () => {
      // One after the other, because each lesson can teach another language.
      for (const { lesson, level, island } of upcoming.slice(0, PREFETCH_COUNT)) {
        const taught = contentLanguage(island.id, uiLanguage, level.contentLanguage);
        await prefetchLessons([lesson], taught);
      }
      await prefetchScenes(
        catalogValue,
        upcoming.slice(0, PREFETCH_COUNT).map(({ lesson }) => lesson),
      );
    })();
  }, [catalogValue, path, progress, progressReady, uiLanguage]);

  const loading = catalog.status === 'loading' || !pathReady;
  const lessons = catalogValue && path ? pathLessons(catalogValue, path.lessonIds) : [];
  // Also when the catalog could not be loaded: the map explains that and offers a retry.
  if (!loading && (!path || lessons.length === 0)) return <Navigate to="/map" replace />;

  // Only with the progress, so Nunu never stands on one stone first and then jumps to another.
  const unfinished = progressReady ? unfinishedInPath(lessons, progress) : [];
  // When every lesson left waits for a newer app, opening one says so.
  const next = (playableFirst(unfinished) ?? unfinished[0])?.lesson;
  const finished = !loading && progressReady && !next;
  return (
    <PathScreen
      art={WORLD_MAP_ART}
      title={t('map.myPath')}
      stars={pathStars(lessons, progress)}
      levels={
        path && !loading
          ? [
              {
                id: 'my-path',
                // The adult typed the name once, so it is the same in every language.
                title: { en: path.title },
                lessons: lessons.map(({ lesson }) => lesson),
              },
            ]
          : undefined
      }
      progress={progress}
      next={next}
      finishedMessage={finished ? t('map.pathFinished') : undefined}
      language={uiLanguage}
      onBack={() => navigate('/map')}
      onOpen={(lessonId) => navigate(lessonInPathAddress(lessonId))}
    />
  );
}
