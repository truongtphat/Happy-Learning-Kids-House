import type { Language } from '@dreamylearn/language';
import { type SceneDraft, validateSceneDraft } from '@dreamylearn/lesson-schema';
import { useEffect, useRef, useState } from 'react';

import { type Pictures, readPictures } from './read-pictures';

const MOMENTS = ['thinking', 'right', 'wrong'] as const;
/** Enough for a long time in the editor, and an end for a mistake that sends pictures forever. */
const MAX_PICTURES = 60;
const MAX_PICTURE_BYTES = 1024 * 1024;

export type SceneMoment = (typeof MOMENTS)[number];

export type SceneMessage = { scene?: unknown; moment?: unknown; pictures?: unknown };

export type ScenePreviewState = {
  status: 'scene';
  receivedAt: number;
  scene: SceneDraft;
  /** Every picture received so far: the Studio sends each one once. */
  pictures: Pictures;
  moment: SceneMoment;
  /** Changes only with a message that names a moment, so moving a friend does not cheer again. */
  momentAt: number;
  language?: Language;
};

const isMoment = (value: unknown): value is SceneMoment =>
  (MOMENTS as readonly unknown[]).includes(value);

function addPictures(kept: Pictures, received: Pictures): Pictures {
  const added = Object.entries(received)
    .filter(([name, file]) => !(name in kept) && file.size <= MAX_PICTURE_BYTES)
    .slice(0, MAX_PICTURES - Object.keys(kept).length);
  return added.length === 0 ? kept : { ...kept, ...Object.fromEntries(added) };
}

/** Every message brings new objects; an equal outfit stays the same one, or Nunu is dressed again at every step of a drag. */
function keepOutfit(scene: SceneDraft, last: SceneDraft | undefined): SceneDraft {
  const isSame = last && JSON.stringify(last.outfit) === JSON.stringify(scene.outfit);
  return isSame ? { ...scene, outfit: last.outfit } : scene;
}

/** null: the scene is broken, so the last good one stays. */
export function readScene(
  message: SceneMessage,
  receivedAt: number,
  language: Language | undefined,
  last?: ScenePreviewState,
): ScenePreviewState | null {
  const result = validateSceneDraft(message.scene);
  if (!result.ok) return null;
  const hasMoment = isMoment(message.moment);
  return {
    status: 'scene',
    receivedAt,
    scene: keepOutfit(result.value, last?.scene),
    pictures: addPictures(last?.pictures ?? {}, readPictures(message.pictures)),
    moment: hasMoment ? (message.moment as SceneMoment) : (last?.moment ?? 'thinking'),
    momentAt: hasMoment ? receivedAt : (last?.momentAt ?? receivedAt),
    language: language ?? last?.language,
  };
}

/** Unlike `usePictureUrls`, an address stays the same when more pictures arrive, so nothing flickers. */
export function useKeptPictureUrls(pictures: Pictures): Readonly<Record<string, string>> {
  const kept = useRef<Readonly<Record<string, string>>>({});
  const [urls, setUrls] = useState<Readonly<Record<string, string>>>({});

  useEffect(() => {
    const added = Object.entries(pictures).filter(([name]) => !(name in kept.current));
    if (added.length === 0) return;
    kept.current = {
      ...kept.current,
      ...Object.fromEntries(added.map(([name, file]) => [name, URL.createObjectURL(file)])),
    };
    setUrls(kept.current);
  }, [pictures]);

  useEffect(
    () => () => {
      Object.values(kept.current).forEach((url) => URL.revokeObjectURL(url));
      kept.current = {};
    },
    [],
  );

  return urls;
}
