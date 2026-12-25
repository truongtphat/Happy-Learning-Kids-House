/** Middle of the eyes, tilt and eye distance in pixels of the picture, so head items fit every pose. */
export type NunuEyes = {
  x: number;
  y: number;
  tilt: number;
  distance: number;
  /** For a turned head: how far its middle is from the middle of the eyes. Hats sit there. */
  headShift?: number;
};
type NunuPoseInfo = {
  width: number;
  height: number;
  /** Left out: this pose cannot wear an outfit. */
  eyes?: NunuEyes;
};

const POSES = {
  wave: { width: 325, height: 480, eyes: { x: 134, y: 141, tilt: -6, distance: 114 } },
  point: {
    width: 325,
    height: 480,
    eyes: { x: 174, y: 129, tilt: -11, distance: 98, headShift: -24 },
  },
  clap: { width: 266, height: 480, eyes: { x: 97, y: 136, tilt: 6, distance: 105, headShift: 24 } },
  think: {
    width: 270,
    height: 480,
    eyes: { x: 157, y: 134, tilt: -13, distance: 103, headShift: -12 },
  },
  thumb: { width: 316, height: 480, eyes: { x: 147, y: 133, tilt: 0, distance: 104 } },
  sleep: { width: 504, height: 344 },
  stand: { width: 278, height: 480, eyes: { x: 138, y: 142, tilt: 0, distance: 112 } },
} as const satisfies Record<string, NunuPoseInfo>;

export type DrawnPose = keyof typeof POSES;
export const NUNU_POSES: Readonly<Record<DrawnPose, NunuPoseInfo>> = POSES;

/** Poses whose picture may still be missing, and what Nunu does until then. Add it to POSES once drawn. */
const FALLBACKS = {
  listen: 'think',
  look: 'think',
  count: 'think',
  carry: 'think',
  arrange: 'think',
  jump: 'clap',
  dance: 'clap',
  proud: 'clap',
  heart: 'thumb',
  idea: 'thumb',
} as const satisfies Record<string, DrawnPose>;

export type NunuPose = DrawnPose | keyof typeof FALLBACKS;

export const isDrawn = (pose: NunuPose): pose is DrawnPose => pose in POSES;

export function drawnPose(pose: NunuPose): DrawnPose {
  return isDrawn(pose) ? pose : FALLBACKS[pose];
}

export function poseUrl(pose: DrawnPose): string {
  return `/art/nunu/${pose}-v1.webp`;
}

/** Fetches pictures ahead, so Nunu can react at once and also offline. */
export function preloadPictures(urls: readonly string[]): void {
  for (const url of urls) new Image().src = url;
}
