import type { Outfit } from '@dreamylearn/lesson-schema';
import { useEffect, useState } from 'react';

import { type DrawnPose, poseUrl } from '../nunu';
import { loadPicture } from './load-picture';
import { outfitLayers } from './outfit-layers';

export type PaintedLayer = { picture: HTMLImageElement; color: string };
export type DressedPose = { pose: DrawnPose; layers: readonly PaintedLayer[] };

/** The latest pose whose pictures have all settled, so Nunu, scarf and backpack change together. */
export function useDressedPose(pose: DrawnPose, outfit: Outfit): DressedPose {
  const [dressed, setDressed] = useState<DressedPose>({ pose, layers: [] });

  useEffect(() => {
    let active = true;
    const layers = outfitLayers(pose, outfit).map(async ({ url, color }) => {
      const picture = await loadPicture(url);
      return picture ? [{ picture, color }] : [];
    });
    void Promise.all([Promise.all(layers), loadPicture(poseUrl(pose))]).then(([loaded]) => {
      if (active) setDressed({ pose, layers: loaded.flat() });
    });
    return () => {
      active = false;
    };
  }, [pose, outfit]);

  return dressed;
}
