import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { Button } from '@dreamylearn/ui';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { LinkButton } from '../../../shared/ui/LinkButton';
import type { SceneListItem } from '../scenes-api';
import { isArchived } from './scene-state';
import { type PictureIds, ScenePicture } from './ScenePicture';
import { SceneStateBadge } from './SceneStateBadge';
import { SceneUses } from './SceneUses';

type SceneCardProps = {
  scene: SceneListItem;
  pictureIds: PictureIds;
  busy: boolean;
  onCopy: () => void;
  onArchive: () => void;
  onBringBack: () => void;
};

export function SceneCard({
  scene,
  pictureIds,
  busy,
  onCopy,
  onArchive,
  onBringBack,
}: SceneCardProps) {
  const { t } = useTranslation();
  const headingId = useId();
  const name = localize(scene.name, useLanguage());

  return (
    <li
      aria-labelledby={headingId}
      className="flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-card"
    >
      <ScenePicture scene={scene} pictureIds={pictureIds} />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h2 id={headingId} className="font-heading text-xl font-semibold break-words">
          {name}
        </h2>
        <SceneStateBadge state={scene.state} />
        <SceneUses uses={scene.usedBy} />
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          {isArchived(scene) ? (
            <Button size="compact" variant="secondary" disabled={busy} onClick={onBringBack}>
              {t('scenes.bringBack')}
            </Button>
          ) : (
            <>
              <LinkButton to={`/scenes/${scene.id}`} aria-describedby={headingId}>
                {t('common.edit')}
              </LinkButton>
              <Button size="compact" variant="secondary" disabled={busy} onClick={onCopy}>
                {t('scenes.copy')}
              </Button>
              <Button size="compact" variant="secondary" disabled={busy} onClick={onArchive}>
                {t('scenes.archive')}
              </Button>
            </>
          )}
        </div>
      </div>
    </li>
  );
}
