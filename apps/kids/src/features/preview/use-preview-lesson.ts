import { type LessonPack, validateLessonPack } from '@dreamylearn/lesson-schema';
import { useEffect, useState } from 'react';

import { type Language, SUPPORTED_LANGUAGES } from '../../shared/i18n/i18n';

export const PREVIEW_LESSON_MESSAGE = 'preview-lesson';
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
  | { status: 'invalid'; errors: string[] };

export interface TrustedSender {
  origin: string;
  source: unknown;
}

type PreviewMessage = {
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

// Only the Studio window that opened or contains this page may send a lesson; anything else is ignored.
export function readPreviewMessage(
  event: MessageEvent,
  trusted: TrustedSender,
): PreviewState | null {
  if (event.origin !== trusted.origin || event.source !== trusted.source) return null;
  const data = event.data as PreviewMessage | null;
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
    language: SUPPORTED_LANGUAGES.find((language) => language === data.language),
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
