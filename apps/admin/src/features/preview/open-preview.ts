import type { SceneDraft } from '@dreamylearn/lesson-schema';

import type { PreviewPictures } from './preview-pictures';

export const PREVIEW_PATH = '/preview';
export const PREVIEW_READY_MESSAGE = 'preview-ready';
export const PREVIEW_LESSON_MESSAGE = 'preview-lesson';
export const PREVIEW_COLORING_MESSAGE = 'preview-coloring';
export const PREVIEW_SCENE_MESSAGE = 'preview-scene';
export const PREVIEW_LAYOUT_MESSAGE = 'preview-layout';

// Sends the message only to the kids window, and only after that window reports it is ready.
function openKidsWindow(kidsOrigin: string, send: (post: (message: unknown) => void) => void) {
  if (!kidsOrigin) return null;
  const previewWindow = window.open(`${kidsOrigin}${PREVIEW_PATH}`, '_blank');
  if (!previewWindow) return null;

  const onMessage = (event: MessageEvent) => {
    if (event.origin !== kidsOrigin || event.source !== previewWindow) return;
    if (event.data?.type !== PREVIEW_READY_MESSAGE) return;
    window.removeEventListener('message', onMessage);
    send((message) => previewWindow.postMessage(message, kidsOrigin));
  };
  window.addEventListener('message', onMessage);
  return previewWindow;
}

export function openPreview(
  kidsOrigin: string,
  content: unknown,
  pictures?: Promise<PreviewPictures>,
  scene?: SceneDraft,
): Window | null {
  return openKidsWindow(kidsOrigin, (post) => {
    const message = { type: PREVIEW_LESSON_MESSAGE, content, scene };
    if (!pictures) return post(message);
    void pictures.then((files) => post({ ...message, pictures: files }));
  });
}

export type ColoringPreview = { name: unknown; lines?: Blob; boxes: unknown; sizes: unknown };

/** The drawing desk of the kids app with this picture. It saves nothing. */
export function openColoringPreview(
  kidsOrigin: string,
  loadColoring: () => Promise<ColoringPreview>,
): Window | null {
  return openKidsWindow(kidsOrigin, (post) => {
    void loadColoring().then((coloring) => post({ type: PREVIEW_COLORING_MESSAGE, ...coloring }));
  });
}
