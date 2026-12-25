import { localize, type LocalizedText } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { Notice } from '../../../shared/ui/Notice';
import { LocalizedTextField } from '../../editor/LocalizedTextField';
import { createScene, type SceneListItem } from '../scenes-api';
import { sceneSources } from './scene-state';
import { type PictureIds, ScenePicture } from './ScenePicture';

const MAX_NAME_LENGTH = 40;
const BLANK = '';

type NewSceneDialogProps = {
  scenes: readonly SceneListItem[];
  pictureIds: PictureIds;
  /** Chosen at the start: the scene whose "Copy" was pressed. */
  copyOf?: string;
  onCreated: (id: string) => void;
  onCancel: () => void;
};

export function NewSceneDialog({
  scenes,
  pictureIds,
  copyOf = BLANK,
  onCreated,
  onCancel,
}: NewSceneDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState<LocalizedText>({ en: '' });
  const [source, setSource] = useState(copyOf);
  const [errorKey, setErrorKey] = useState<string>();
  const [busy, setBusy] = useState(false);
  const { templates, others } = sceneSources(scenes);
  const hasNames = name.en.trim() !== '' && (name.vi ?? '').trim() !== '';

  async function create() {
    setBusy(true);
    setErrorKey(undefined);
    const result = await createScene(name, source || undefined);
    if (result.ok) {
      onCreated(result.data.id);
      return;
    }
    setBusy(false);
    setErrorKey(result.errorKey);
  }

  const choice = (scene: SceneListItem) => (
    <SourceChoice
      key={scene.id}
      scene={scene}
      pictureIds={pictureIds}
      checked={source === scene.id}
      onChoose={() => setSource(scene.id)}
    />
  );

  return (
    <ConfirmDialog
      title={t('scenes.new')}
      confirmLabel={t('scenes.create')}
      confirmDisabled={busy || !hasNames}
      onConfirm={() => void create()}
      onCancel={onCancel}
    >
      <LocalizedTextField
        label={t('scenes.name')}
        value={name}
        onChange={setName}
        readOnly={busy}
        maxLength={MAX_NAME_LENGTH}
      />
      <fieldset disabled={busy} className="flex flex-col gap-4">
        <legend className="sr-only">{t('scenes.new')}</legend>
        <label className="flex min-h-11 items-center gap-3 font-bold">
          <input
            type="radio"
            name="source"
            className="size-5 accent-primary"
            checked={source === BLANK}
            onChange={() => setSource(BLANK)}
          />
          {t('scenes.blank')}
        </label>
        <SourceGroup title={t('scenes.fromTemplate')}>{templates.map(choice)}</SourceGroup>
        <SourceGroup title={t('scenes.copy')}>{others.map(choice)}</SourceGroup>
      </fieldset>
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
    </ConfirmDialog>
  );
}

function SourceGroup({ title, children }: { title: string; children: ReactNode[] }) {
  if (children.length === 0) return null;
  return (
    <div role="group" aria-label={title}>
      <p className="mb-2 font-bold">{title}</p>
      <div className="grid grid-cols-2 gap-3">{children}</div>
    </div>
  );
}

type SourceChoiceProps = {
  scene: SceneListItem;
  pictureIds: PictureIds;
  checked: boolean;
  onChoose: () => void;
};

function SourceChoice({ scene, pictureIds, checked, onChoose }: SourceChoiceProps) {
  const language = useLanguage();
  return (
    <label className="flex cursor-pointer flex-col gap-2 rounded-xl border border-border p-2 has-checked:outline-3 has-checked:outline-primary">
      <ScenePicture scene={scene} pictureIds={pictureIds} className="rounded-lg" />
      <span className="flex items-center gap-3 break-words">
        <input
          type="radio"
          name="source"
          className="size-5 shrink-0 accent-primary"
          checked={checked}
          onChange={onChoose}
        />
        {localize(scene.name, language)}
      </span>
    </label>
  );
}
