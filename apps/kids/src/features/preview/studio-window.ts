export function isEmbedded(): boolean {
  return window.parent !== window;
}

/** The Studio window that opened or contains this page, and its address. */
export function studioWindow(): { origin: string; source: Window } | null {
  const origin = import.meta.env.VITE_ADMIN_ORIGIN ?? '';
  const source = isEmbedded() ? window.parent : (window.opener as Window | null);
  return origin && source ? { origin, source } : null;
}

/** Only the Studio's address can read it. */
export function sendToStudio(message: { type: string }): void {
  const studio = studioWindow();
  studio?.source.postMessage(message, studio.origin);
}
