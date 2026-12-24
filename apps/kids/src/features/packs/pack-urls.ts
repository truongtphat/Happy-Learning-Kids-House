import type { SceneRef } from '@dreamylearn/lesson-schema';

export const PACKS_BASE = '/packs';
export type PackRef = { lessonId: string; version: number };

export function catalogUrl(): string {
  return `${PACKS_BASE}/catalog.json`;
}

export function packFileUrl(ref: PackRef, file: string): string {
  return `${PACKS_BASE}/${encodeURIComponent(ref.lessonId)}/v${ref.version}/${encodeURIComponent(file)}`;
}

export function artCornerFileUrl(file: string): string {
  return `${PACKS_BASE}/art-corner/${encodeURIComponent(file)}`;
}

export function sceneFileUrl(ref: SceneRef, file: string): string {
  return `${PACKS_BASE}/scenes/${encodeURIComponent(ref.sceneId)}/v${ref.version}/${encodeURIComponent(file)}`;
}
