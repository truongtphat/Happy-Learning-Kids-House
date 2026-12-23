import type { Outfit } from '@dreamylearn/lesson-schema';
import { lazy, Suspense } from 'react';

import { type DrawnPose, NUNU_POSES, poseUrl } from './nunu';

export type NunuPictureProps = {
  pose: DrawnPose;
  /** '' when a text next to it already says the same. */
  label: string;
  /** Scarf and backpack colors and a head item; only for poses that can wear one. */
  outfit?: Outfit;
  className?: string;
};

// Without the clothes, for example offline before they were ever loaded, Nunu is still there.
const DressedNunu = lazy(() =>
  import('./nunu-outfit/DressedNunu').catch(() => ({ default: UndressedNunu })),
);

export function NunuPicture(props: NunuPictureProps) {
  const { pose, outfit } = props;
  if (!outfit || !NUNU_POSES[pose].eyes) return <UndressedNunu {...props} />;
  return (
    <Suspense
      fallback={<UndressedNunu {...props} className={`opacity-0 ${props.className ?? ''}`} />}
    >
      <DressedNunu {...props} outfit={outfit} />
    </Suspense>
  );
}

function UndressedNunu({ pose, label, className = '' }: NunuPictureProps) {
  const { width, height } = NUNU_POSES[pose];
  return (
    <img
      src={poseUrl(pose)}
      alt={label}
      width={width}
      height={height}
      decoding="async"
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
