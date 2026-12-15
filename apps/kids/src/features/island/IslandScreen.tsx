import { Button, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';

import { findIsland, type FixtureLevel } from '../../shared/fixtures/islands';
import { ArtPlaceholder } from '../../shared/ui/ArtPlaceholder';

export function IslandScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { islandId } = useParams();
  const island = findIsland(islandId);

  if (!island || !island.playable) {
    return (
      <ScreenFrame topBar={<TopBar homeLabel={t('nav.home')} onHome={() => navigate('/map')} />}>
        <p className="text-xl md:text-2xl">{t('island.notFound')}</p>
        <div className="flex justify-center">
          <Button size="lg" icon="←" onClick={() => navigate('/map')}>
            {t('common.backToMap')}
          </Button>
        </div>
      </ScreenFrame>
    );
  }

  const nextLevel: FixtureLevel | undefined =
    island.levels.find((level) => level.stars === 0) ?? island.levels[0];

  return (
    <ScreenFrame
      topBar={
        <TopBar
          title={t(island.nameKey)}
          backLabel={t('nav.back')}
          onBack={() => navigate(-1)}
          homeLabel={t('nav.home')}
          onHome={() => navigate('/map')}
        />
      }
      actionBar={
        nextLevel ? (
          <Button size="lg" icon="▶" onClick={() => navigate(`/lesson/${nextLevel.lessonId}`)}>
            {t('island.play')}
          </Button>
        ) : null
      }
    >
      <ArtPlaceholder label={t(island.nameKey)} className="h-32 md:h-48" />
      <ol className="flex flex-col gap-3">
        {island.levels.map((level, index) => {
          const number = index + 1;
          const title = t(level.titleKey);
          return (
            <li key={level.id}>
              <Button
                variant="secondary"
                className="w-full justify-start"
                aria-label={t('island.levelLabel', { number, title, count: level.stars })}
                onClick={() => navigate(`/lesson/${level.lessonId}`)}
              >
                <span>{number}.</span>
                <span className="flex-1 text-left">{title}</span>
                <span className="flex items-center gap-1 text-reward">
                  <span aria-hidden="true">★</span>
                  <span className="text-ink">{level.stars}</span>
                </span>
              </Button>
            </li>
          );
        })}
      </ol>
    </ScreenFrame>
  );
}
