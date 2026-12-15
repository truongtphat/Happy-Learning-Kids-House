import { IslandCard, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { FIXTURE_ISLANDS } from '../../shared/fixtures/islands';
import { ArtPlaceholder } from '../../shared/ui/ArtPlaceholder';

export function WorldMapScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <ScreenFrame topBar={<TopBar title={t('map.title')} />}>
      <ArtPlaceholder label={t('map.artLabel')} className="h-40 md:h-64" />
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {FIXTURE_ISLANDS.map((island) => {
          const stars = island.levels.reduce((sum, level) => sum + level.stars, 0);
          return (
            <li key={island.id}>
              {island.playable ? (
                <IslandCard
                  island={island.id}
                  name={t(island.nameKey)}
                  stars={stars}
                  starsLabel={t('map.stars', { count: stars })}
                  onOpen={() => navigate(`/island/${island.id}`)}
                />
              ) : (
                <IslandCard
                  island={island.id}
                  name={t(island.nameKey)}
                  comingSoon
                  comingSoonLabel={t('map.comingSoon')}
                />
              )}
            </li>
          );
        })}
      </ul>
    </ScreenFrame>
  );
}
