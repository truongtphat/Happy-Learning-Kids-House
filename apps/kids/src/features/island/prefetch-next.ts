import {
  type Catalog,
  type LessonRef,
  nextLessons,
  sceneForLesson,
  selectPackFiles,
} from '@dreamylearn/lesson-schema';

import type { Language } from '../../shared/i18n/i18n';
import { preferredVoice, resolveAudio, VOICES } from '../audio';
import {
  browserConnection,
  loadManifest,
  prefetchFiles,
  prefetchScene,
  sceneFileUrl,
  shouldPrefetch,
} from '../packs';

const PREFETCH_COUNT = 2;

/** The lesson to play next and the one after it. */
export function lessonsToPrefetch(catalog: Catalog, next: LessonRef): LessonRef[] {
  return [next, ...nextLessons(catalog, next.lessonId, PREFETCH_COUNT - 1)];
}

/** Same fallback order as playback, so the downloaded voice is the one that will play. */
export function pickVoice(language: Language, voiceIds: string[]): string | undefined {
  const slot = { [language]: Object.fromEntries(voiceIds.map((id) => [id, id])) };
  return resolveAudio(slot, language, preferredVoice(language), VOICES)?.voiceId;
}

export async function prefetchLessons(
  refs: LessonRef[],
  taughtLanguage: Language,
  uiLanguage: Language,
): Promise<void> {
  if (!shouldPrefetch(browserConnection())) return;
  const languages = [...new Set([taughtLanguage, uiLanguage])];
  for (const ref of refs) {
    try {
      const manifest = await loadManifest(ref);
      await prefetchFiles(ref, selectPackFiles(manifest, languages, pickVoice));
    } catch {
      // best effort: a failed prefetch only means the lesson loads online later
    }
  }
}

/** Each scene once, however many of the lessons share it. */
export async function prefetchScenes(catalog: Catalog, lessons: LessonRef[]): Promise<void> {
  if (!shouldPrefetch(browserConnection())) return;
  const scenes = new Map(
    lessons.flatMap(({ lessonId }) => {
      const ref = sceneForLesson(catalog, lessonId);
      return ref ? [[sceneFileUrl(ref, ''), ref] as const] : [];
    }),
  );
  for (const ref of scenes.values()) await prefetchScene(ref);
}
