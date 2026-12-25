import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { Notice } from '../../../shared/ui/Notice';
import type { StaffResult } from '../../session/staff-call';
import { canBeShown } from '../list/scene-state';
import type { PictureIds } from '../list/ScenePicture';
import { SceneRadio } from '../list/SceneRadio';
import type { SceneListItem } from '../scenes-api';

export type ScenePickerProps = {
  title: string;
  /** What no choice means here: no scene, or the one of the island. */
  noneLabel: string;
  scenes: readonly SceneListItem[];
  pictureIds: PictureIds;
  chosenId: string | null;
  save: (sceneId: string | null) => Promise<StaffResult<unknown>>;
  onSaved: () => void;
  onCancel: () => void;
};

export function ScenePicker({
  title,
  noneLabel,
  scenes,
  pictureIds,
  chosenId,
  save,
  onSaved,
  onCancel,
}: ScenePickerProps) {
  const { t } = useTranslation();
  const [sceneId, setSceneId] = useState(chosenId);
  const [errorKey, setErrorKey] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    setErrorKey(undefined);
    const result = await save(sceneId);
    setBusy(false);
    if (result.ok) onSaved();
    else setErrorKey(result.errorKey);
  }

  return (
    <ConfirmDialog
      title={title}
      confirmLabel={t('scenes.use.choose')}
      confirmDisabled={busy || sceneId === chosenId}
      onConfirm={() => void confirm()}
      onCancel={onCancel}
    >
      <fieldset disabled={busy} className="flex flex-col gap-4">
        <legend className="sr-only">{title}</legend>
        <label className="flex min-h-11 items-center gap-3 font-bold">
          <input
            type="radio"
            name="scene"
            className="size-5 accent-primary"
            checked={sceneId === null}
            onChange={() => setSceneId(null)}
          />
          {noneLabel}
        </label>
        <div className="grid grid-cols-2 gap-3">
          {scenes.filter(canBeShown).map((scene) => (
            <SceneRadio
              key={scene.id}
              scene={scene}
              pictureIds={pictureIds}
              checked={sceneId === scene.id}
              onChoose={() => setSceneId(scene.id)}
            />
          ))}
        </div>
      </fieldset>
      <p className="text-ink-soft">{t('scenes.reachesChildren')}</p>
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
    </ConfirmDialog>
  );
}
