import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { useLoadable } from '../../../shared/api/use-loadable';
import { FilterButtons } from '../../../shared/ui/FilterButtons';
import { Notice } from '../../../shared/ui/Notice';
import { listMedia } from '../../media/media-api';
import { mediaFileName } from '../../media/media-name';
import { useSession } from '../../session/session';
import type { StaffResult } from '../../session/staff-call';
import { archiveScene, listScenes, type SceneListItem, unarchiveScene } from '../scenes-api';
import { ArchiveSceneDialog } from './ArchiveSceneDialog';
import { NewSceneDialog } from './NewSceneDialog';
import { isArchived } from './scene-state';
import { SceneCard } from './SceneCard';
import type { PictureIds } from './ScenePicture';

type LoadedScenes = { scenes: SceneListItem[]; pictureIds: PictureIds };
type OpenDialog = { kind: 'new'; copyOf?: string } | { kind: 'archive'; scene: SceneListItem };

export function ScenesScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const isAdmin = session.status === 'signedIn' && session.role === 'admin';
  if (isAdmin) return <SceneList />;
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <h1 className="font-heading text-2xl font-semibold">{t('scenes.title')}</h1>
      <p>{t('scenes.adminsOnly')}</p>
    </div>
  );
}

// Without the media list the scenes are still useful, only without their pictures.
async function loadScenes(): Promise<StaffResult<LoadedScenes>> {
  const [scenes, media] = await Promise.all([listScenes(), listMedia({ kind: 'image' })]);
  if (!scenes.ok) return scenes;
  const pictures = media.ok ? media.data : [];
  const pictureIds = new Map(pictures.map((asset) => [mediaFileName(asset), asset.id]));
  return { ok: true, data: { scenes: scenes.data, pictureIds } };
}

function SceneList() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [state, reload] = useLoadable(loadScenes);
  const [filter, setFilter] = useState<'active' | 'archived'>('active');
  const [dialog, setDialog] = useState<OpenDialog>();
  const [errorKey, setErrorKey] = useState<string>();
  const [busy, setBusy] = useState(false);
  const { scenes, pictureIds } =
    state.status === 'ready' ? state.data : { scenes: [], pictureIds: new Map<string, string>() };
  const archivedScenes = scenes.filter(isArchived);
  const activeScenes = scenes.filter((scene) => !isArchived(scene));
  const shown = filter === 'archived' ? archivedScenes : activeScenes;

  // Reads the list again also after an error: someone else may have changed it.
  async function change(call: () => Promise<StaffResult<unknown>>) {
    setDialog(undefined);
    setErrorKey(undefined);
    setBusy(true);
    const result = await call();
    if (!result.ok) setErrorKey(result.errorKey);
    setBusy(false);
    reload();
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-semibold">{t('scenes.title')}</h1>
        {state.status === 'ready' ? (
          <Button size="compact" onClick={() => setDialog({ kind: 'new' })}>
            {t('scenes.new')}
          </Button>
        ) : null}
      </div>
      {state.status === 'loading' ? <p role="status">{t('nav.loading')}</p> : null}
      {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
      {state.status === 'ready' ? (
        <>
          <div className="self-start">
            <FilterButtons
              label={t('voices.columns.status')}
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'active', label: t('scenes.title'), count: activeScenes.length },
                {
                  value: 'archived',
                  label: t('scenes.state.archived'),
                  count: archivedScenes.length,
                },
              ]}
            />
          </div>
          {shown.length === 0 ? <p className="text-ink-soft">{t('scenes.empty')}</p> : null}
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(18rem,100%),1fr))] gap-4">
            {shown.map((scene) => (
              <SceneCard
                key={scene.id}
                scene={scene}
                pictureIds={pictureIds}
                busy={busy}
                onCopy={() => setDialog({ kind: 'new', copyOf: scene.id })}
                onArchive={() => setDialog({ kind: 'archive', scene })}
                onBringBack={() => void change(() => unarchiveScene(scene.id))}
              />
            ))}
          </ul>
        </>
      ) : null}
      {dialog?.kind === 'new' ? (
        <NewSceneDialog
          scenes={scenes}
          pictureIds={pictureIds}
          copyOf={dialog.copyOf}
          onCreated={(id) => void navigate(`/scenes/${id}`)}
          onCancel={() => setDialog(undefined)}
        />
      ) : null}
      {dialog?.kind === 'archive' ? (
        <ArchiveSceneDialog
          scene={dialog.scene}
          onConfirm={() => void change(() => archiveScene(dialog.scene.id))}
          onCancel={() => setDialog(undefined)}
        />
      ) : null}
    </div>
  );
}
