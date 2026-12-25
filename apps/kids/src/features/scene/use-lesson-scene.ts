import type { SceneDraft, SceneRef } from '@dreamylearn/lesson-schema';
import { useMemo } from 'react';

import { loadScene, sceneFileUrl, useLoad } from '../packs';

export type PictureUrl = (file: string) => string | undefined;

export type LessonScene = {
  /** Left out while it loads: the layout already keeps the space, so nothing jumps later. */
  scene?: SceneDraft;
  /** undefined: not here yet, only in the Studio's preview. */
  pictureUrl: PictureUrl;
};

/** undefined: no scene, or it could not be loaded, so the lesson has the plain screen. */
export function useLessonScene(ref: SceneRef | undefined): LessonScene | undefined {
  const loaded = useLoad(ref ?? null, loadScene);
  const scene = loaded.status === 'ready' ? loaded.value : undefined;
  const isMissing = !ref || (loaded.status !== 'loading' && !scene);
  return useMemo(
    () =>
      isMissing || !ref ? undefined : { scene, pictureUrl: (file) => sceneFileUrl(ref, file) },
    [isMissing, ref, scene],
  );
}
