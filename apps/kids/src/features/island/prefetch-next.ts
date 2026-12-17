import {
  type Catalog,
  type LessonRef,
  nextLessons,
  selectPackFiles,
} from '@dreamylearn/lesson-schema';

import type { Language } from '../../shared/i18n/i18n';
import { contentLanguage, preferredVoice, resolveAudio, VOICES } from '../audio';
import { browserConnection, loadManifest, prefetchFiles, shouldPrefetch } from '../packs';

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
  island: string,
  uiLanguage: Language,
): Promise<void> {
  if (!shouldPrefetch(browserConnection())) return;
  const languages = [...new Set([contentLanguage(island, uiLanguage), uiLanguage])];
  for (const ref of refs) {
    try {
      const manifest = await loadManifest(ref);
      await prefetchFiles(ref, selectPackFiles(manifest, languages, pickVoice));
    } catch {
      // best effort: a failed prefetch only means the lesson loads online later
    }
  }
}
