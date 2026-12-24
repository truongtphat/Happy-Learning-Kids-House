import type { Language } from '@dreamylearn/language';

import type { PackFile, PackManifest } from './pack-manifest';

/** Picks one voice from those available for a language (the app applies its fallback order). */
export type PickVoice = (language: Language, voiceIds: string[]) => string | undefined;

export function selectPackFiles(
  manifest: PackManifest,
  languages: Language[],
  pickVoice: PickVoice,
): PackFile[] {
  const chosenVoice = new Map<Language, string>();
  for (const language of new Set(languages)) {
    const voiceIds = [
      ...new Set(
        manifest.files
          .filter((file) => file.kind === 'audio' && file.lang === language && file.voiceId)
          .map((file) => file.voiceId as string),
      ),
    ];
    const voice = voiceIds.length > 0 ? pickVoice(language, voiceIds) : undefined;
    if (voice) chosenVoice.set(language, voice);
  }
  return manifest.files.filter(
    (file) =>
      file.kind !== 'audio' ||
      (file.lang !== undefined && chosenVoice.get(file.lang) === file.voiceId),
  );
}

export function packBytes(files: PackFile[]): number {
  return files.reduce((total, file) => total + file.bytes, 0);
}
