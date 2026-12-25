import { type RefObject, useEffect, useRef, useState } from 'react';

/** Menu, title and buttons around the frame. */
const USED_HEIGHT = 250;
const MIN_HEIGHT = 420;

/** How much smaller a frame of this size must be shown to fit into the element and the window. */
export function useScale(
  width: number,
  height: number,
): [RefObject<HTMLDivElement | null>, number] {
  const room = useRef<HTMLDivElement>(null);
  const [free, setFree] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = room.current;
    if (!element) return;
    const measure = () =>
      setFree({
        width: element.clientWidth,
        height: Math.max(MIN_HEIGHT, window.innerHeight - USED_HEIGHT),
      });
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(element);
    window.addEventListener('resize', measure);
    return () => {
      sizes.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // Before measuring, any size but zero: positions are divided by it.
  if (free.width === 0) return [room, 0.5];
  return [room, Math.min(1, free.width / width, free.height / height)];
}
