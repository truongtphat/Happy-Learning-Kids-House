import type { SceneDraft } from '@dreamylearn/lesson-schema';
import { useEffect, useState } from 'react';

import { loadSceneOfLesson } from './scene-of-lesson';

/** Undefined while loading, without a scene, and for staff who may not see scenes. */
export function useSceneOfLesson(
  lessonId: string,
  levelId: string | undefined,
  isAdmin: boolean,
): SceneDraft | undefined {
  const [scene, setScene] = useState<SceneDraft>();
  useEffect(() => {
    if (!isAdmin || !levelId) return;
    let active = true;
    void loadSceneOfLesson({ id: lessonId, levelId }).then((loaded) => {
      if (active) setScene(loaded);
    });
    return () => {
      active = false;
    };
  }, [lessonId, levelId, isAdmin]);
  return scene;
}
