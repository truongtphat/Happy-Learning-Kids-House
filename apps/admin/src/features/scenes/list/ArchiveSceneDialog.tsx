import { localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { Notice } from '../../../shared/ui/Notice';
import type { SceneListItem } from '../scenes-api';
import { SceneUses } from './SceneUses';

type ArchiveSceneDialogProps = {
  scene: SceneListItem;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Asks once. A scene in use says where, and cannot be archived. */
export function ArchiveSceneDialog({ scene, onConfirm, onCancel }: ArchiveSceneDialogProps) {
  const { t } = useTranslation();
  const isUsed = scene.usedBy.length > 0;
  const name = localize(scene.name, useLanguage());
  return (
    <ConfirmDialog
      title={`${t('scenes.archive')}: ${name}`}
      confirmLabel={t('scenes.archive')}
      confirmDisabled={isUsed}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      {isUsed ? <Notice tone="warning">{t('scenes.inUse')}</Notice> : null}
      <SceneUses uses={scene.usedBy} />
    </ConfirmDialog>
  );
}
