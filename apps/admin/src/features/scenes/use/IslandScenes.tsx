import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { Button } from '@dreamylearn/ui';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../../shared/api/use-loadable';
import { Notice } from '../../../shared/ui/Notice';
import { type PictureIds, ScenePicture } from '../list/ScenePicture';
import {
  chooseIslandScene,
  listStaffIslands,
  type SceneListItem,
  type StaffIsland,
} from '../scenes-api';
import { ScenePicker } from './ScenePicker';

type IslandScenesProps = {
  scenes: readonly SceneListItem[];
  pictureIds: PictureIds;
  onChanged: () => void;
};

/** Every island with its scene, also the ones that are not open yet. */
export function IslandScenes({ scenes, pictureIds, onChanged }: IslandScenesProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const headingId = useId();
  const [islands, reload] = useLoadable(listStaffIslands);
  const [chosen, setChosen] = useState<StaffIsland>();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="font-heading text-xl font-semibold">
        {t('scenes.use.islands')}
      </h2>
      <p className="text-ink-soft">{t('scenes.reachesChildren')}</p>
      {islands.status === 'loading' ? <p role="status">{t('nav.loading')}</p> : null}
      {islands.status === 'failed' ? <Notice tone="error">{t(islands.errorKey)}</Notice> : null}
      {islands.status === 'ready' ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(22rem,100%),1fr))] gap-3">
          {islands.data.map((island) => {
            const scene = scenes.find(({ id }) => id === island.sceneId);
            const name = localize(island.name, language);
            return (
              <li
                key={island.id}
                aria-label={name}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
              >
                <ScenePicture
                  scene={scene ?? { background: null }}
                  pictureIds={pictureIds}
                  className="w-28 shrink-0 rounded-lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-bold break-words">{name}</p>
                  <p className="text-ink-soft">
                    {scene ? localize(scene.name, language) : t('scenes.use.none')}
                  </p>
                </div>
                <Button
                  size="compact"
                  variant="secondary"
                  aria-label={`${t('scenes.use.choose')}: ${name}`}
                  onClick={() => setChosen(island)}
                >
                  {t('scenes.use.choose')}
                </Button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {chosen ? (
        <ScenePicker
          title={`${t('scenes.use.island')}: ${localize(chosen.name, language)}`}
          noneLabel={t('scenes.use.none')}
          scenes={scenes}
          pictureIds={pictureIds}
          chosenId={chosen.sceneId}
          save={(sceneId) => chooseIslandScene(chosen.id, sceneId)}
          onSaved={() => {
            setChosen(undefined);
            reload();
            onChanged();
          }}
          onCancel={() => setChosen(undefined)}
        />
      ) : null}
    </section>
  );
}
