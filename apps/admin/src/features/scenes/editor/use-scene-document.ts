import type { SceneDraft } from '@dreamylearn/lesson-schema';
import { useCallback, useState } from 'react';

import type { MediaAsset } from '../../media/media-api';
import type { StaffResult } from '../../session/staff-call';
import { readSceneContent } from '../scene-content';
import {
  createScene,
  getScene,
  publishScene,
  restoreSceneVersion,
  saveSceneDraft,
  type SceneDetail,
  type SceneName,
} from '../scenes-api';
import { useSceneAutosave } from './logic/use-scene-autosave';
import { useSceneHistory } from './logic/use-scene-history';

export type OpenScene = {
  detail: SceneDetail;
  content: SceneDraft;
  /** The media library: names, sizes and what can be chosen. */
  pictures: MediaAsset[];
};

/** What is saved and undone together. */
export type EditedScene = { content: SceneDraft; name: SceneName };

type Published = Pick<SceneDetail, 'state' | 'versions'>;

/** The scene being edited: undo, saving, publishing, and getting along with other windows. */
export function useSceneDocument({ detail, content }: OpenScene) {
  const [first] = useState<EditedScene>(() => ({ content, name: detail.name }));
  const history = useSceneHistory(first);
  const { value: edited, change, reset } = history;
  const [published, setPublished] = useState<Published>(detail);
  const [errorKey, setErrorKey] = useState<string>();
  const [busy, setBusy] = useState(false);
  const {
    state: saving,
    saveAll,
    accept,
  } = useSceneAutosave(
    edited,
    { value: first, draftUpdatedAt: detail.draftUpdatedAt },
    async (value, draftUpdatedAt) => {
      const result = await saveSceneDraft(detail.id, { ...value, draftUpdatedAt });
      if (result.ok) setPublished(result.data);
      return result;
    },
  );

  const changeScene = useCallback(
    (update: (scene: SceneDraft) => SceneDraft, gesture?: string) =>
      change((current) => {
        const next = update(current.content);
        return next === current.content ? current : { ...current, content: next };
      }, gesture),
    [change],
  );

  async function run<T>(call: () => Promise<StaffResult<T>>): Promise<T | undefined> {
    setBusy(true);
    setErrorKey(undefined);
    const result = await call();
    setBusy(false);
    if (result.ok) return result.data;
    setErrorKey(result.errorKey);
    return undefined;
  }

  /** The server has this draft now, so it counts as saved. */
  function take(server: SceneDetail, show: (value: EditedScene) => void) {
    const serverContent = readSceneContent(server);
    if (!serverContent) return setErrorKey('errors.generic');
    const value = { content: serverContent, name: server.name };
    accept(value, server.draftUpdatedAt);
    setPublished(server);
    show(value);
  }

  async function loadNewer() {
    const newer = await run(() => getScene(detail.id));
    if (newer) take(newer, reset);
  }

  /** The id of the copy, once everything here is safe in it. */
  async function keepMine(): Promise<string | undefined> {
    const copy = await run(async () => {
      const created = await createScene(edited.name);
      if (!created.ok) return created;
      const { id, draftUpdatedAt } = created.data;
      return saveSceneDraft(id, { ...edited, draftUpdatedAt });
    });
    if (copy) accept(edited, detail.draftUpdatedAt);
    return copy?.id;
  }

  /** Into the draft, as one step to undo. Children see it only after publishing. */
  async function useVersionAgain(version: number) {
    const restored = await run(async (): Promise<StaffResult<SceneDetail>> => {
      if (!(await saveAll())) return { ok: false, errorKey: 'scenes.publishing.saveFirst' };
      return restoreSceneVersion(detail.id, version);
    });
    if (restored) take(restored, (value) => change(() => value));
  }

  async function publish(): Promise<StaffResult<SceneDetail>> {
    const draftUpdatedAt = await saveAll();
    if (!draftUpdatedAt) return { ok: false, errorKey: 'scenes.publishing.saveFirst' };
    const result = await publishScene(detail.id, draftUpdatedAt);
    if (result.ok) {
      accept(edited, result.data.draftUpdatedAt);
      setPublished(result.data);
    }
    return result;
  }

  return {
    ...history,
    edited,
    changeScene,
    published,
    saving,
    busy,
    errorKey,
    loadNewer,
    keepMine,
    useVersionAgain,
    publish,
  };
}
