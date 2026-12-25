import { isLanguage, type Language } from '@dreamylearn/language';
import { type LessonPack, validateLessonPack } from '@dreamylearn/lesson-schema';
import { useEffect, useState } from 'react';

import type { OpenDesk } from '../art-corner/desk/open-desk';
import { type ColoringMessage, readColoring } from './read-coloring';

export const PREVIEW_LESSON_MESSAGE = 'preview-lesson';
export const PREVIEW_COLORING_MESSAGE = 'preview-coloring';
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
      pictures: Record<string, Blob>;
    }
  | { status: 'coloring'; receivedAt: number; desk: OpenDesk; language?: Language }
  | { status: 'invalid'; errors: string[] };

export interface TrustedSender {
  origin: string;
  source: unknown;
}

type PreviewMessage = ColoringMessage & {
  type?: unknown;
  content?: unknown;
  language?: unknown;
  activityId?: unknown;
  pictures?: unknown;
};

function readPictures(value: unknown): Record<string, Blob> {
  if (typeof value !== 'object' || value === null) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, Blob] => entry[1] instanceof Blob),
  );
}

// Only the Studio window that opened or contains this page may send something; anything else is ignored.
export function readPreviewMessage(
  event: MessageEvent,
  trusted: TrustedSender,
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
  if (data?.type !== PREVIEW_LESSON_MESSAGE) return null;
  const result = validateLessonPack(data.content);
  if (!result.ok) return { status: 'invalid', errors: result.errors };
  const pack = result.value;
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
  };
}

export function isEmbedded(): boolean {
  return window.parent !== window;
}

function senderWindow(): Window | null {
  return isEmbedded() ? window.parent : (window.opener as Window | null);
}

export function usePreviewLesson(): PreviewState {
  const [state, setState] = useState<PreviewState>({ status: 'waiting' });

  useEffect(() => {
    const adminOrigin = import.meta.env.VITE_ADMIN_ORIGIN ?? '';
    const sender = senderWindow();
    if (!adminOrigin || !sender) return;

    const onMessage = (event: MessageEvent) => {
      const next = readPreviewMessage(event, { origin: adminOrigin, source: sender });
      if (next) setState(next);
    };
    window.addEventListener('message', onMessage);
    sender.postMessage({ type: PREVIEW_READY_MESSAGE }, adminOrigin);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return state;
}
