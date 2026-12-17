export const PACKS_BASE = '/packs';
export type PackRef = { lessonId: string; version: number };

export function catalogUrl(): string {
  return `${PACKS_BASE}/catalog.json`;
}

export function packFileUrl(ref: PackRef, file: string): string {
  return `${PACKS_BASE}/${encodeURIComponent(ref.lessonId)}/v${ref.version}/${encodeURIComponent(file)}`;
}
