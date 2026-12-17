import { type LessonPack, validateLessonPack } from '@dreamylearn/lesson-schema';
import { useEffect, useState } from 'react';

export const PREVIEW_LESSON_MESSAGE = 'preview-lesson';
export const PREVIEW_READY_MESSAGE = 'preview-ready';

export type PreviewState =
  | { status: 'waiting' }
  | { status: 'ready'; pack: LessonPack }
  | { status: 'invalid'; errors: string[] };

export interface TrustedSender {
  origin: string;
  source: unknown;
}

// Only the admin window that opened this page may send a lesson; anything else is ignored.
export function readPreviewMessage(
  event: MessageEvent,
  trusted: TrustedSender,
): PreviewState | null {
  if (event.origin !== trusted.origin || event.source !== trusted.source) return null;
  const data = event.data as { type?: unknown; content?: unknown } | null;
  if (data?.type !== PREVIEW_LESSON_MESSAGE) return null;
  const result = validateLessonPack(data.content);
  return result.ok
    ? { status: 'ready', pack: result.value }
    : { status: 'invalid', errors: result.errors };
}

export function usePreviewLesson(): PreviewState {
  const [state, setState] = useState<PreviewState>({ status: 'waiting' });

  useEffect(() => {
    const adminOrigin = import.meta.env.VITE_ADMIN_ORIGIN ?? '';
    const opener: Window | null = window.opener;
    if (!adminOrigin || !opener) return;

    const onMessage = (event: MessageEvent) => {
      const next = readPreviewMessage(event, { origin: adminOrigin, source: opener });
      if (next) setState(next);
    };
    window.addEventListener('message', onMessage);
    opener.postMessage({ type: PREVIEW_READY_MESSAGE }, adminOrigin);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return state;
}
