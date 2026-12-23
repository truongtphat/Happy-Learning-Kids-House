import type { Outfit } from '@dreamylearn/lesson-schema';
import { useEffect, useRef, useState } from 'react';

import { type DrawnPose, poseUrl } from '../nunu';
import { loadPicture } from './load-picture';
import { outfitLayers } from './outfit-layers';

export type PaintedLayer = { picture: HTMLImageElement; color: string };
export type DressedPose = {
  pose: DrawnPose;
  layers: readonly PaintedLayer[];
  /** False only until the first pose is dressed, so a child never sees Nunu change clothes. */
  ready: boolean;
};

export const DRESSING_LIMIT_MS = 2_500;

/** The latest pose whose pictures have all settled, so Nunu, scarf and backpack change together. */
export function useDressedPose(pose: DrawnPose, outfit: Outfit): DressedPose {
  const [dressed, setDressed] = useState<DressedPose>({ pose, layers: [], ready: false });
  const shown = useRef(false);

  useEffect(() => {
    let active = true;
    const dress = (layers: readonly PaintedLayer[]) => {
      if (!active) return;
      active = false;
      shown.current = true;
      setDressed({ pose, layers, ready: true });
    };
    // Only for the first pose: later ones wait, while the pose before stays on the screen.
    const limit = shown.current ? undefined : setTimeout(() => dress([]), DRESSING_LIMIT_MS);
    const layers = outfitLayers(pose, outfit).map(async ({ url, color }) => {
      const picture = await loadPicture(url);
      return picture ? [{ picture, color }] : [];
    });
    void Promise.all([Promise.all(layers), loadPicture(poseUrl(pose))]).then(([loaded]) => {
      dress(loaded.flat());
    });
    return () => {
      active = false;
      clearTimeout(limit);
    };
  }, [pose, outfit]);

  return dressed;
}
