import { useEffect, useState } from 'react';

/** False until the browser has painted once, so pictures never delay the first text on a slow network. */
export function useAfterFirstPaint(): boolean {
  const [painted, setPainted] = useState(false);

  useEffect(() => {
    // A frame callback runs before its paint, so the paint is done only in the one after it.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setPainted(true));
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return painted;
}
