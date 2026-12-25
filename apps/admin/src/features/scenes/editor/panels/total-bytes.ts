import { type SceneDraft, sceneImages } from '@dreamylearn/lesson-schema';

import type { MediaAsset } from '../../../media/media-api';
import { mediaFileName } from '../../../media/media-name';

/** Each picture counts once, however often it is used. */
export function totalBytes(scene: SceneDraft, pictures: readonly MediaAsset[]): number {
  const used = sceneImages(scene);
  return pictures
    .filter((asset) => used.includes(mediaFileName(asset)))
    .reduce((sum, { bytes }) => sum + Number(bytes), 0);
}
