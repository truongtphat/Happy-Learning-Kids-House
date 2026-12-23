import type { MediaAsset } from './media-api';

export const MAX_MEDIA_NAME_LENGTH = 80;

/** The last part of the storage key; lessons refer to a file by this name. */
export function mediaFileName(asset: Pick<MediaAsset, 'r2Key'>): string {
  return asset.r2Key.slice(asset.r2Key.lastIndexOf('/') + 1);
}

/** Files uploaded before names existed show their file name. */
export function mediaName(asset: Pick<MediaAsset, 'r2Key' | 'name'>): string {
  return asset.name ?? mediaFileName(asset);
}

export function suggestedName(fileName: string): string {
  return fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[-_\s]+/g, ' ')
    .trim()
    .slice(0, MAX_MEDIA_NAME_LENGTH);
}
