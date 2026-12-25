import { useEffect, useRef, useState } from 'react';

import { useMediaFile } from './use-media-file';

type MediaPictureProps = {
  mediaId: string;
  /** Shown instead of the picture when it cannot be loaded. */
  name: string;
  className?: string;
};

/** Decorative: the name is always written next to it. Loads once it comes near the screen. */
export function MediaPicture({ mediaId, name, className = '' }: MediaPictureProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined');
  const file = useMediaFile(visible ? mediaId : undefined);

  useEffect(() => {
    const frame = frameRef.current;
    if (visible || !frame) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setVisible(true);
      },
      { rootMargin: '200px' },
    );
    observer.observe(frame);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={frameRef}
      className={`grid shrink-0 grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden ${className}`}
    >
      {file.status === 'ready' ? (
        <img src={file.url} alt="" className="size-full object-contain" />
      ) : null}
      {file.status === 'failed' ? <span className="break-all text-ink-soft">{name}</span> : null}
    </div>
  );
}
