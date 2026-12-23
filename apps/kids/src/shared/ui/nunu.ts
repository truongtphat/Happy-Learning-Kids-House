/** Middle of the eyes, tilt and eye distance in pixels of the picture, so head items fit every pose. */
export type NunuEyes = { x: number; y: number; tilt: number; distance: number };
type NunuPoseInfo = {
  width: number;
  height: number;
  /** Left out: this pose cannot wear an outfit. */
  eyes?: NunuEyes;
};

const POSES = {
  wave: { width: 325, height: 480, eyes: { x: 134, y: 141, tilt: -6, distance: 114 } },
  point: { width: 325, height: 480, eyes: { x: 174, y: 129, tilt: -11, distance: 98 } },
  clap: { width: 266, height: 480, eyes: { x: 97, y: 136, tilt: 6, distance: 105 } },
  think: { width: 270, height: 480, eyes: { x: 157, y: 134, tilt: -13, distance: 103 } },
  thumb: { width: 316, height: 480, eyes: { x: 147, y: 133, tilt: 0, distance: 104 } },
  sleep: { width: 504, height: 344 },
  stand: { width: 278, height: 480, eyes: { x: 138, y: 142, tilt: 0, distance: 112 } },
} as const satisfies Record<string, NunuPoseInfo>;

export type NunuPose = keyof typeof POSES;
export const NUNU_POSES: Readonly<Record<NunuPose, NunuPoseInfo>> = POSES;

export function poseUrl(pose: NunuPose): string {
  return `/art/nunu/${pose}-v1.webp`;
}

/** Fetches poses ahead, so Nunu can react at once and also offline. */
export function preloadNunu(poses: readonly NunuPose[]): void {
  for (const pose of poses) new Image().src = poseUrl(pose);
}
