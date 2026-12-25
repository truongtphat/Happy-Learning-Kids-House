import { type SceneDraft, validateSceneDraft } from '@dreamylearn/lesson-schema';

import type { SceneDetail } from './scenes-api';

/** The API writes `null` where the format of scenes leaves a value out. Undefined: not a scene. */
export function readSceneContent({
  content,
}: Pick<SceneDetail, 'content'>): SceneDraft | undefined {
  const withoutNulls: unknown = JSON.parse(JSON.stringify(content), (_key, value: unknown) =>
    value === null ? undefined : value,
  );
  const result = validateSceneDraft(withoutNulls);
  return result.ok ? result.value : undefined;
}
