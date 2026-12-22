import { Button, Icon, IslandCard, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { ISLAND_ART, WORLD_MAP_ART } from '../../shared/ui/art';
import { ArtImage } from '../../shared/ui/ArtImage';
import { useAccessGuard } from '../access';
import { useCatalog } from '../packs';
import { useLessonProgress } from '../progress';
import { useTimeUpRedirect } from '../time-limit';
import { islandStars } from './island-stars';

export function WorldMapScreen() {
  useAccessGuard();
  useTimeUpRedirect();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const catalog = useCatalog();
  const { progress } = useLessonProgress();

  return (
    <ScreenFrame
      topBar={
        <TopBar
          title={t('map.title')}
          end={
            <Button
              variant="ghost"
              icon={<Icon name="star" className="text-reward" />}
              onClick={() => navigate('/rewards')}
            >
              {t('rewards.open')}
            </Button>
          }
        />
      }
    >
      <ArtImage
        art={WORLD_MAP_ART}
        alt={t('map.artLabel')}
        sizes="(min-width: 1200px) 1136px, 100vw"
        priority
        className="h-auto w-full rounded-[var(--radius-card)]"
      />
      {catalog.status === 'error' ? (
        <>
          <p className="text-center text-xl">{t('map.loadError')}</p>
          <div className="flex justify-center">
            <Button variant="secondary" icon={<Icon name="again" />} onClick={catalog.reload}>
              {t('common.retry')}
            </Button>
          </div>
        </>
      ) : null}
      {catalog.status === 'ready' ? (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {catalog.value.islands.map((island) => {
            const name = t(`islands.${island.id}`);
            const art = (
              <ArtImage
                art={ISLAND_ART[island.id]}
                alt=""
                sizes="64px"
                className="h-16 w-12 rounded object-cover"
              />
            );
            const stars = islandStars(island, progress);
            return (
              <li key={island.id}>
                {island.status === 'live' ? (
                  <IslandCard
                    island={island.id}
                    name={name}
                    art={art}
                    stars={stars}
                    starsLabel={t('map.stars', { count: stars })}
                    onOpen={() => navigate(`/island/${island.id}`)}
                  />
                ) : (
                  <IslandCard
                    island={island.id}
                    name={name}
                    art={art}
                    comingSoon
                    comingSoonLabel={t('map.comingSoon')}
                  />
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </ScreenFrame>
  );
}
