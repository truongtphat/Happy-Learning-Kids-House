import { isLanguage, type Language } from '@dreamylearn/language';
import {
  type LessonPack,
  type SceneDraft,
  validateLessonPack,
  validateSceneDraft,
} from '@dreamylearn/lesson-schema';
import { useEffect, useState } from 'react';

import type { OpenDesk } from '../art-corner/desk/open-desk';
import { type ColoringMessage, readColoring } from './read-coloring';
import { type Pictures, readPictures } from './read-pictures';
import { sendToStudio, studioWindow } from './studio-window';
import { readScene, type SceneMessage, type ScenePreviewState } from './use-preview-scene';

export const PREVIEW_LESSON_MESSAGE = 'preview-lesson';
export const PREVIEW_COLORING_MESSAGE = 'preview-coloring';
export const PREVIEW_SCENE_MESSAGE = 'preview-scene';
export const PREVIEW_READY_MESSAGE = 'preview-ready';

export type PreviewState =
  | { status: 'waiting' }
  | {
      status: 'ready';
      /** Changes with every message, so the same lesson can be played again. */
      receivedAt: number;
      pack: LessonPack;
      startAt: number;
      language?: Language;
      /** Pictures from the media library, by file name; this app has no staff sign-in to load them. */
      pictures: Pictures;
      /** Shown behind the lesson; its pictures are among `pictures`. */
      scene?: SceneDraft;
    }
  | ScenePreviewState
  | { status: 'coloring'; receivedAt: number; desk: OpenDesk; language?: Language }
  | { status: 'invalid'; errors: string[] };

export interface TrustedSender {
  origin: string;
  source: unknown;
}

type PreviewMessage = ColoringMessage &
  SceneMessage & {
    type?: unknown;
    content?: unknown;
    language?: unknown;
    activityId?: unknown;
  };

// Only the Studio window that opened or contains this page may send something; anything else is ignored.
export function readPreviewMessage(
  event: MessageEvent,
  trusted: TrustedSender,
  current?: PreviewState,
): PreviewState | null {
  if (event.origin !== trusted.origin || event.source !== trusted.source) return null;
  const data = event.data as PreviewMessage | null;
  const language = isLanguage(data?.language) ? data.language : undefined;
  if (data?.type === PREVIEW_COLORING_MESSAGE) {
    const coloring = readColoring(data);
    return coloring.ok
      ? { status: 'coloring', receivedAt: event.timeStamp, desk: coloring.value, language }
      : { status: 'invalid', errors: coloring.errors };
  }
  if (data?.type === PREVIEW_SCENE_MESSAGE) {
    const last = current?.status === 'scene' ? current : undefined;
    return readScene(data, event.timeStamp, language, last);
  }
  if (data?.type !== PREVIEW_LESSON_MESSAGE) return null;
  const result = validateLessonPack(data.content);
  if (!result.ok) return { status: 'invalid', errors: result.errors };
  const pack = result.value;
  const scene = validateSceneDraft(data.scene);
  return {
    status: 'ready',
    receivedAt: event.timeStamp,
    pack,
    startAt: Math.max(
      0,
      pack.activities.findIndex((activity) => activity.id === data.activityId),
    ),
    language,
    pictures: readPictures(data.pictures),
    ...(scene.ok ? { scene: scene.value } : {}),
  };
}

export function usePreviewLesson(): PreviewState {
  const [state, setState] = useState<PreviewState>({ status: 'waiting' });

  useEffect(() => {
    const studio = studioWindow();
    if (!studio) return;

    const onMessage = (event: MessageEvent) => {
      setState((current) => readPreviewMessage(event, studio, current) ?? current);
    };
    window.addEventListener('message', onMessage);
    sendToStudio({ type: PREVIEW_READY_MESSAGE });
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return state;
}
