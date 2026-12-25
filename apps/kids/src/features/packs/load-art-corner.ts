import {
  type ArtCorner,
  type ColoringPicture,
  validateArtCorner,
} from '@dreamylearn/lesson-schema';

import { browserConnection, loadJson, PackLoadError, shouldPrefetch } from './load-pack';
import { cachedFetch } from './pack-cache';
import { artCornerFileUrl } from './pack-urls';

/** Pictures and crayons as the Studio published them last; offline, as this device saw them last. */
export async function loadArtCorner(): Promise<ArtCorner> {
  const url = artCornerFileUrl('art-corner.json');
  const result = validateArtCorner(await loadJson(url, 'network-first'));
  if (!result.ok) throw new PackLoadError(result.errors.join('; '), url);
  return result.value;
}

export async function loadPictureLines({ image }: ColoringPicture): Promise<Blob> {
  const url = artCornerFileUrl(image);
  const response = await cachedFetch(url, 'cache-first');
  if (!response.ok) throw new PackLoadError(`HTTP ${response.status}`, url);
  return response.blob();
}

/** So every picture can also be started offline. Best effort, like every prefetch. */
export async function prefetchPictures(pictures: readonly ColoringPicture[]): Promise<void> {
  if (!shouldPrefetch(browserConnection())) return;
  for (const { image } of pictures) {
    await cachedFetch(artCornerFileUrl(image), 'cache-first').catch(() => undefined);
  }
}
