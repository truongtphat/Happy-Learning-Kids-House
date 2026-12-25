import type { SceneDraft } from '@dreamylearn/lesson-schema';
import { Button, ToolIcon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { Panel } from '../../../../shared/ui/Panel';
import type { MediaAsset } from '../../../media/media-api';
import { mediaFileName } from '../../../media/media-name';
import { ScenePicture } from '../../list/ScenePicture';
import type { ChangeScene } from '../canvas/FriendHandle';
import { canAddFriend, setBackground } from '../logic/scene-ops';
import { totalBytes } from './total-bytes';

type PicturePanelProps = {
  scene: SceneDraft;
  pictures: readonly MediaAsset[];
  change: ChangeScene;
  onChooseBackground: () => void;
  onAddFriend: () => void;
};

/** Background, new friends, and how large all pictures are together. */
export function PicturePanel({
  scene,
  pictures,
  change,
  onChooseBackground,
  onAddFriend,
}: PicturePanelProps) {
  const { t } = useTranslation();
  const hasRoom = canAddFriend(scene);

  return (
    <Panel title={t('scenes.pictures.title')} className="flex flex-col gap-3">
      <ScenePicture
        scene={{ background: scene.background ?? null }}
        pictureIds={new Map(pictures.map((asset) => [mediaFileName(asset), asset.id]))}
        className="rounded-lg"
      />
      <div className="flex flex-wrap gap-2">
        <Button size="compact" variant="secondary" onClick={onChooseBackground}>
          {t('scenes.panel.chooseBackground')}
        </Button>
        {scene.background ? (
          <Button
            size="compact"
            variant="secondary"
            onClick={() => change((current) => setBackground(current, undefined))}
          >
            {t('scenes.panel.remove')}
          </Button>
        ) : null}
      </div>
      <Button
        size="compact"
        icon={<ToolIcon name="plus" size={20} />}
        className="self-start"
        disabled={!hasRoom}
        onClick={onAddFriend}
      >
        {t('scenes.pictures.addFriend')}
      </Button>
      {hasRoom ? null : <p>{t('scenes.panel.full')}</p>}
      <p className="text-ink-soft">
        {t('scenes.panel.totalSize', {
          size: Math.ceil(totalBytes(scene, pictures) / 1024),
        })}
      </p>
    </Panel>
  );
}
