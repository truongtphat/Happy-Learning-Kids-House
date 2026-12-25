import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useLoadable } from '../../../shared/api/use-loadable';
import { Notice } from '../../../shared/ui/Notice';
import { listMedia } from '../../media/media-api';
import { mediaFileName, mediaName } from '../../media/media-name';
import type { StaffResult } from '../../session/staff-call';
import { readSceneContent } from '../scene-content';
import { getScene } from '../scenes-api';
import { type OpenScene, SceneEditor } from './SceneEditor';

export function SceneEditorScreen() {
  const { sceneId = '' } = useParams();
  // Starts over for each scene: a copy opens on this same route.
  return <LoadedScene key={sceneId} sceneId={sceneId} />;
}

async function openScene(sceneId: string): Promise<StaffResult<OpenScene>> {
  const [scene, media] = await Promise.all([getScene(sceneId), listMedia({ kind: 'image' })]);
  if (!scene.ok) return scene;
  const content = readSceneContent(scene.data);
  if (!content) return { ok: false, errorKey: 'errors.generic' };
  const pictures = media.ok ? media.data : [];
  return {
    ok: true,
    data: {
      detail: scene.data,
      content,
      pictureNames: new Map(pictures.map((asset) => [mediaFileName(asset), mediaName(asset)])),
    },
  };
}

function LoadedScene({ sceneId }: { sceneId: string }) {
  const { t } = useTranslation();
  const [state] = useLoadable(useCallback(() => openScene(sceneId), [sceneId]));
  if (state.status === 'ready') return <SceneEditor opened={state.data} />;
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <Link to="/scenes" className="inline-flex min-h-11 items-center self-start underline">
        {t('scenes.title')}
      </Link>
      {state.status === 'loading' ? (
        <p role="status">{t('nav.loading')}</p>
      ) : (
        <Notice tone="error">{t(state.errorKey)}</Notice>
      )}
    </div>
  );
}
