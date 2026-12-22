const POSES = {
  wave: { width: 325, height: 480 },
  point: { width: 325, height: 480 },
  clap: { width: 266, height: 480 },
  think: { width: 270, height: 480 },
  thumb: { width: 316, height: 480 },
  sleep: { width: 504, height: 344 },
  stand: { width: 278, height: 480 },
} as const;

export type NunuPose = keyof typeof POSES;

export type NunuPictureProps = {
  pose: NunuPose;
  /** '' when a text next to it already says the same. */
  label: string;
  className?: string;
};

function poseUrl(pose: NunuPose): string {
  return `/art/nunu/${pose}-v1.webp`;
}

export function NunuPicture({ pose, label, className = '' }: NunuPictureProps) {
  const { width, height } = POSES[pose];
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

/** Fetches poses ahead, so Nunu can react at once and also offline. */
export function preloadNunu(poses: readonly NunuPose[]): void {
  for (const pose of poses) new Image().src = poseUrl(pose);
}
