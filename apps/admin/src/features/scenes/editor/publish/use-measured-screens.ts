import { useEffect, useState } from 'react';

import { SCREEN_SIZES, SCREENS, type ScreenSize } from '../canvas/screen-sizes';
import type { SceneLayout } from '../logic/geometry';

/** The card may move a little while its text and pictures arrive. */
const SETTLE_MS = 400;

type Layouts = ReadonlyMap<ScreenSize, SceneLayout>;

/** Shows one screen after another and keeps where things are on each. */
export function useMeasuredScreens(layout: SceneLayout | undefined): {
  size: ScreenSize;
  setSize: (size: ScreenSize) => void;
  layouts: Layouts;
  isDone: boolean;
} {
  const [size, setSize] = useState<ScreenSize>('wide');
  const [layouts, setLayouts] = useState<Layouts>(new Map());
  const isDone = layouts.size === SCREENS.length;

  useEffect(() => {
    if (isDone || !layout) return;
    // Right after a change of size, the last report is still about the old one.
    if (Math.abs(layout.playArea.width - SCREEN_SIZES[size].width) > 2) return;
    const timer = setTimeout(() => {
      const next = new Map(layouts).set(size, layout);
      setLayouts(next);
      setSize(SCREENS.find((screen) => !next.has(screen)) ?? 'wide');
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [isDone, layout, layouts, size]);

  return { size, setSize, layouts, isDone };
}
