import { NUNU_POSES, type NunuPose, poseUrl } from './nunu';

export type NunuPictureProps = {
  pose: NunuPose;
  /** '' when a text next to it already says the same. */
  label: string;
  className?: string;
};

export function NunuPicture({ pose, label, className = '' }: NunuPictureProps) {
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
