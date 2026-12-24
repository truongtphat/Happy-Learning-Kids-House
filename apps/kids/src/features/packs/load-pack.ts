import {
  type Catalog,
  keepKnownFiles,
  keepKnownLevels,
  type LessonPack,
  type PackFile,
  type PackManifest,
  validateCatalog,
  validateLessonPack,
  validateManifest,
} from '@dreamylearn/lesson-schema';

import { markAsNewer } from './newer-lessons';
import { cachedFetch, type FetchStrategy } from './pack-cache';
import { catalogUrl, packFileUrl, type PackRef } from './pack-urls';
import { unknownFormats } from './unknown-formats';

export class PackLoadError extends Error {
  constructor(
    message: string,
    readonly url: string,
  ) {
    super(message);
    this.name = 'PackLoadError';
  }
}

/** Made by a newer app than this one. Everything else about the lesson may be fine. */
export class NewerAppNeededError extends PackLoadError {}

export async function loadJson(url: string, strategy: FetchStrategy): Promise<unknown> {
  let response: Response;
  try {
    response = await cachedFetch(url, strategy);
  } catch {
    throw new PackLoadError('offline and not cached', url);
  }
  if (!response.ok) throw new PackLoadError(`HTTP ${response.status}`, url);
  try {
    return await response.json();
  } catch {
    throw new PackLoadError('not valid JSON', url);
  }
}

export async function loadCatalog(): Promise<Catalog> {
  const url = catalogUrl();
  const value = await loadJson(url, 'network-first');
  const result = validateCatalog(keepKnownLevels(value));
  if (!result.ok) throw new PackLoadError(result.errors.join('; '), url);
  return result.value;
}

export async function loadLessonPack(ref: PackRef): Promise<LessonPack> {
  const url = packFileUrl(ref, 'lesson.json');
  const value = await loadJson(url, 'cache-first');
  const result = validateLessonPack(value);
  if (!result.ok) {
    const formats = unknownFormats(value);
    if (formats.length > 0) {
      markAsNewer(ref.lessonId);
      throw new NewerAppNeededError(`unknown question formats: ${formats.join(', ')}`, url);
    }
    throw new PackLoadError(result.errors.join('; '), url);
  }
  if (result.value.lessonId !== ref.lessonId) throw new PackLoadError('lesson id mismatch', url);
  return result.value;
}

export async function loadManifest(ref: PackRef): Promise<PackManifest> {
  const url = packFileUrl(ref, 'manifest.json');
  const value = await loadJson(url, 'cache-first');
  const result = validateManifest(keepKnownFiles(value));
  if (!result.ok) throw new PackLoadError(result.errors.join('; '), url);
  if (result.value.lessonId !== ref.lessonId) throw new PackLoadError('lesson id mismatch', url);
  if (result.value.version !== ref.version) throw new PackLoadError('version mismatch', url);
  return result.value;
}

/** Best effort: failures are ignored. Returns how many files are cached afterwards. */
export async function prefetchFiles(ref: PackRef, files: PackFile[]): Promise<number> {
  let cached = 0;
  for (const file of files) {
    try {
      const response = await cachedFetch(packFileUrl(ref, file.path), 'cache-first');
      if (response.ok) cached += 1;
    } catch {
      // ignored: prefetch is an optimisation, play never depends on it
    }
  }
  return cached;
}

export type ConnectionInfo = { saveData?: boolean; effectiveType?: string };

export function shouldPrefetch(connection: ConnectionInfo | undefined): boolean {
  if (!connection) return true; // browsers without the API: assume a normal connection
  if (connection.saveData) return false;
  return connection.effectiveType !== 'slow-2g' && connection.effectiveType !== '2g';
}

export function browserConnection(): ConnectionInfo | undefined {
  return (navigator as Navigator & { connection?: ConnectionInfo }).connection;
}
