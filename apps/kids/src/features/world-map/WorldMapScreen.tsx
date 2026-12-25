import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { Button, Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { useAccessGuard } from '../access';
import {
  lessonInPathAddress,
  PATH_ADDRESS,
  pathLessons,
  pathStars,
  unfinishedInPath,
  useActivePath,
} from '../my-path';
import { NextLessonBar } from '../next-lesson';
import { useCatalog } from '../packs';
import { useLessonProgress } from '../progress';
import { useTimeUpRedirect } from '../time-limit';
import { findCurrentIsland } from './current-island';
import { WorldMap } from './WorldMap';

export function WorldMapScreen() {
  const access = useAccessGuard();
  useTimeUpRedirect();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const language = useLanguage();
  const catalog = useCatalog();
  const { progress, ready } = useLessonProgress();
  const islands = catalog.status === 'ready' ? catalog.value : undefined;
  const { path, ready: pathReady } = useActivePath();
  const myLessons = islands && path ? pathLessons(islands, path.lessonIds) : [];
  // Only with the progress and the path, so Nunu never stands in one place first and then jumps.
  const settled = ready && pathReady;
  // The adult chose the path, so it comes before the islands until it is finished.
  const nextInPath = settled ? unfinishedInPath(myLessons, progress)[0]?.lesson : undefined;
  const current =
    islands && settled && !nextInPath ? findCurrentIsland(islands, progress) : undefined;
  const totalStars = Object.values(progress).reduce((sum, { bestStars }) => sum + bestStars, 0);

  return (
    <div className="relative flex h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col bg-primary-soft">
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-between gap-3 p-4 max-sm:[&>button]:px-4 [&>button]:pointer-events-auto">
        <Button variant="secondary" icon={<Icon name="back" />} onClick={() => navigate('/')}>
          {t('nav.back')}
        </Button>
        <Button
          variant="secondary"
          aria-label={`${t('map.stickers')}, ${t('map.stars', { count: totalStars })}`}
          onClick={() => navigate('/rewards')}
        >
          {/* On a phone held sideways the words would cover an island. */}
          <span className="[@media(max-height:30rem)]:hidden">{t('map.stickers')}</span>{' '}
          <Icon name="star" className="text-reward" />
          {totalStars}
        </Button>
      </header>
      <main className="relative min-h-0 flex-1">
        <h1 className="sr-only">{t('map.title')}</h1>
        <WorldMap
          catalog={islands}
          progress={progress}
          myPathStars={myLessons.length > 0 ? pathStars(myLessons, progress) : undefined}
          currentPlaceId={nextInPath ? 'path' : current?.island.id}
          onOpenArt={access === 'open' ? () => navigate('/draw') : undefined}
          onOpenPath={() => navigate(PATH_ADDRESS)}
          onOpen={(islandId) => navigate(`/island/${islandId}`)}
        />
        {catalog.status === 'error' ? (
          <div className="absolute inset-x-4 top-1/2 mx-auto flex max-w-md -translate-y-1/2 flex-col items-center gap-4 rounded-[36px] bg-card p-6 text-center shadow-soft">
            <p className="text-xl">{t('map.loadError')}</p>
            <Button size="lg" icon={<Icon name="again" />} onClick={catalog.reload}>
              {t('common.retry')}
            </Button>
          </div>
        ) : null}
      </main>
      {/* Reaches over the map, which then shows behind the round corners. The height is kept free
          from the start, so the map does not change its size when the bar arrives. */}
      <div className="relative z-10 -mt-6 min-h-27 short:min-h-22">
        {nextInPath ? (
          <NextLessonBar
            placeName={t('map.myPath')}
            lessonTitle={localize(nextInPath.title, language)}
            onPlay={() => navigate(lessonInPathAddress(nextInPath.lessonId))}
          />
        ) : null}
        {current ? (
          <NextLessonBar
            placeName={t(`islands.${current.island.id}`)}
            lessonTitle={localize(current.nextLesson.title, language)}
            onPlay={() => navigate(`/lesson/${current.nextLesson.lessonId}`)}
          />
        ) : null}
      </div>
    </div>
  );
}
