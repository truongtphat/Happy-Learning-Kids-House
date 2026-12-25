import type { components } from '@dreamylearn/api-client';
import type { LocalizedText } from '@dreamylearn/language';
import type { SceneDraft } from '@dreamylearn/lesson-schema';

import { getApiClient } from '../../shared/api/api-client';
import { staffCall, type StaffResult } from '../session/staff-call';

type Schemas = components['schemas'];
export type SceneListItem = Schemas['SceneListItem'];
export type SceneDetail = Schemas['SceneResponse'];
export type SceneUse = Schemas['SceneUse'];
export type StaffIsland = Schemas['StaffIslandResponse'];
export type SceneName = Schemas['LocalizedTextResponse'];
type Result<T> = Promise<StaffResult<T>>;

const ERROR_KEYS: Record<string, string> = {
  invalid_scene: 'scenes.errors.invalid',
  missing_name: 'scenes.checks.missingName',
  name_too_long: 'scenes.errors.nameTooLong',
  not_found: 'scenes.errors.notFound',
  scene_changed: 'scenes.changedElsewhere',
  scene_in_use: 'scenes.inUse',
  scene_not_published: 'scenes.errors.notPublished',
  too_many_scenes: 'scenes.errors.tooMany',
};

const at = (id: string) => ({ params: { path: { id } } });

export const listScenes = (): Result<SceneListItem[]> =>
  staffCall(() => getApiClient().GET('/staff/scenes'), ERROR_KEYS);

export const getScene = (id: string): Result<SceneDetail> =>
  staffCall(() => getApiClient().GET('/staff/scenes/{id}', at(id)), ERROR_KEYS);

/** Without `copyOf` the scene is blank. */
export const createScene = (name: LocalizedText, copyOf?: string): Result<SceneDetail> =>
  staffCall(
    () =>
      getApiClient().POST('/staff/scenes', {
        body: { name: { en: name.en, vi: name.vi ?? '' }, copyOf: copyOf ?? null },
      }),
    ERROR_KEYS,
  );

export const saveSceneDraft = (
  id: string,
  draft: { content: SceneDraft; name: SceneName; draftUpdatedAt: string },
): Result<SceneDetail> =>
  staffCall(
    () => getApiClient().PUT('/staff/scenes/{id}/draft', { ...at(id), body: draft }),
    ERROR_KEYS,
  );

export const publishScene = (id: string, draftUpdatedAt: string): Result<SceneDetail> =>
  staffCall(
    () =>
      getApiClient().POST('/staff/scenes/{id}/publish', { ...at(id), body: { draftUpdatedAt } }),
    ERROR_KEYS,
  );

export const restoreSceneVersion = (id: string, version: number): Result<SceneDetail> =>
  staffCall(
    () =>
      getApiClient().POST('/staff/scenes/{id}/versions/{version}/restore', {
        params: { path: { id, version } },
      }),
    ERROR_KEYS,
  );

export const archiveScene = (id: string): Result<SceneDetail> =>
  staffCall(() => getApiClient().POST('/staff/scenes/{id}/archive', at(id)), ERROR_KEYS);

export const unarchiveScene = (id: string): Result<SceneDetail> =>
  staffCall(() => getApiClient().POST('/staff/scenes/{id}/unarchive', at(id)), ERROR_KEYS);

export const listStaffIslands = (): Result<StaffIsland[]> =>
  staffCall(() => getApiClient().GET('/staff/islands'), ERROR_KEYS);

/** null takes the scene away. */
export const chooseIslandScene = (id: string, sceneId: string | null): Result<unknown> =>
  staffCall(
    () => getApiClient().PUT('/staff/islands/{id}/scene', { ...at(id), body: { sceneId } }),
    ERROR_KEYS,
  );

/** null: the lesson uses the scene of its island. */
export const chooseLessonScene = (id: string, sceneId: string | null): Result<unknown> =>
  staffCall(
    () => getApiClient().PUT('/staff/lessons/{id}/scene', { ...at(id), body: { sceneId } }),
    ERROR_KEYS,
  );
