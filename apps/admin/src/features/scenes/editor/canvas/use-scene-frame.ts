import type { Language } from '@dreamylearn/language';
import type { SceneDraft } from '@dreamylearn/lesson-schema';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import {
  PREVIEW_LAYOUT_MESSAGE,
  PREVIEW_READY_MESSAGE,
  PREVIEW_SCENE_MESSAGE,
} from '../../../preview/open-preview';
import {
  type LoadPictures,
  pictureNames,
  type PreviewPictures,
} from '../../../preview/preview-pictures';
import type { Rect, SceneLayout } from '../logic/geometry';

export const OPEN_LIMIT_MS = 15_000;

export type Moment = 'thinking' | 'right' | 'wrong';

type SceneFrameOptions = {
  kidsOrigin: string;
  frameRef: RefObject<HTMLIFrameElement | null>;
  scene: SceneDraft;
  language: Language;
  loadPictures: LoadPictures;
};

function isRect(value: unknown): value is Rect {
  const rect = value as Partial<Rect> | null | undefined;
  return [rect?.x, rect?.y, rect?.width, rect?.height].every(Number.isFinite);
}

function readLayout(data: Partial<Record<keyof SceneLayout, unknown>>): SceneLayout | undefined {
  const { playArea, card, nunu } = data;
  return isRect(playArea) && isRect(card) && isRect(nunu) ? { playArea, card, nunu } : undefined;
}

/** Talks with the kids app in the frame: it draws the scene and says where things are. */
export function useSceneFrame({
  kidsOrigin,
  frameRef,
  scene,
  language,
  loadPictures,
}: SceneFrameOptions) {
  const [readyCount, setReadyCount] = useState(0);
  const [tookTooLong, setTookTooLong] = useState(false);
  const [layout, setLayout] = useState<SceneLayout>();
  const [attempt, setAttempt] = useState(0);
  const sentPictures = useRef(new Set<string>());
  const latest = useRef(scene);
  const moment = useRef<Moment>('thinking');
  const isReady = readyCount > 0;

  const post = useCallback(
    (extra: { moment?: Moment; pictures?: PreviewPictures; language?: Language } = {}) => {
      const message = { type: PREVIEW_SCENE_MESSAGE, scene: latest.current, ...extra };
      frameRef.current?.contentWindow?.postMessage(message, kidsOrigin);
    },
    [frameRef, kidsOrigin],
  );

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== kidsOrigin || event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === PREVIEW_READY_MESSAGE) {
        // Also after a reload: the page has forgotten everything.
        sentPictures.current.clear();
        setReadyCount((count) => count + 1);
      }
      if (event.data?.type === PREVIEW_LAYOUT_MESSAGE) setLayout(readLayout(event.data));
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [frameRef, kidsOrigin]);

  useEffect(() => {
    if (isReady) return;
    const timer = setTimeout(() => setTookTooLong(true), OPEN_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [isReady, attempt]);

  useEffect(() => {
    if (readyCount > 0) post({ moment: moment.current, language });
  }, [readyCount, language, post]);

  // While dragging, many changes can come between two pictures of the screen; the last one counts.
  useEffect(() => {
    latest.current = scene;
    if (readyCount === 0) return;
    const nextFrame = requestAnimationFrame(() => post());
    return () => cancelAnimationFrame(nextFrame);
  }, [readyCount, scene, post]);

  const namesKey = pictureNames(scene).sort().join('\n');
  useEffect(() => {
    if (readyCount === 0) return;
    let active = true;
    void loadPictures(latest.current).then((loaded) => {
      if (!active) return;
      const added = Object.entries(loaded).filter(([name]) => !sentPictures.current.has(name));
      if (added.length === 0) return;
      added.forEach(([name]) => sentPictures.current.add(name));
      post({ pictures: Object.fromEntries(added) });
    });
    return () => {
      active = false;
    };
  }, [readyCount, namesKey, loadPictures, post]);

  const play = useCallback(
    (next: Moment) => {
      moment.current = next;
      post({ moment: next });
    },
    [post],
  );

  const tryAgain = useCallback(() => {
    setTookTooLong(false);
    setAttempt((count) => count + 1);
  }, []);

  return { isReady, hasFailed: tookTooLong && !isReady, layout, play, tryAgain, attempt };
}
