import { isLanguage } from '@dreamylearn/language';

// For an app that was not updated for a while: it leaves out what is in a language it does not
// know, instead of refusing the whole file. Everything else stays for the validation to judge.

type Entry = Record<string, unknown>;

function isEntry(value: unknown): value is Entry {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isInUnknownLanguage(entry: unknown, key: string): boolean {
  if (!isEntry(entry)) return false;
  const language = entry[key];
  return typeof language === 'string' && !isLanguage(language);
}

function keepKnownLevelsOf(island: unknown): unknown {
  if (!isEntry(island) || !Array.isArray(island.levels)) return island;
  const levels = island.levels.filter((level) => !isInUnknownLanguage(level, 'contentLanguage'));
  if (levels.length === island.levels.length) return island;
  // A live island must have a level; without one the child sees it as not open yet.
  return levels.length > 0 ? { ...island, levels } : { ...island, levels, status: 'coming_soon' };
}

/** Takes the content of a catalog file, before it is validated. */
export function keepKnownLevels(value: unknown): unknown {
  if (!isEntry(value) || !Array.isArray(value.islands)) return value;
  return { ...value, islands: value.islands.map(keepKnownLevelsOf) };
}

/** Takes the content of a pack manifest, before it is validated. */
export function keepKnownFiles(value: unknown): unknown {
  if (!isEntry(value) || !Array.isArray(value.files)) return value;
  return { ...value, files: value.files.filter((file) => !isInUnknownLanguage(file, 'lang')) };
}
