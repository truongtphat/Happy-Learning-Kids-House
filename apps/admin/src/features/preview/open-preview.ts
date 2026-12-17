export const PREVIEW_PATH = '/preview';
export const PREVIEW_READY_MESSAGE = 'preview-ready';
export const PREVIEW_LESSON_MESSAGE = 'preview-lesson';

// Sends the lesson only to the kids window, and only after that window reports it is ready.
export function openPreview(kidsOrigin: string, content: unknown): Window | null {
  if (!kidsOrigin) return null;
  const previewWindow = window.open(`${kidsOrigin}${PREVIEW_PATH}`, '_blank');
  if (!previewWindow) return null;

  const onMessage = (event: MessageEvent) => {
    if (event.origin !== kidsOrigin || event.source !== previewWindow) return;
    if (event.data?.type !== PREVIEW_READY_MESSAGE) return;
    previewWindow.postMessage({ type: PREVIEW_LESSON_MESSAGE, content }, kidsOrigin);
    window.removeEventListener('message', onMessage);
  };
  window.addEventListener('message', onMessage);
  return previewWindow;
}
