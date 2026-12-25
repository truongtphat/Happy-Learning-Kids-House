import { type SceneDraft, sceneImages } from '@dreamylearn/lesson-schema';

import type { SceneName } from '../../scenes-api';
import type { ScreenSize } from '../canvas/screen-sizes';
import {
  coveredByCard,
  overlaps,
  type Rect,
  type SceneLayout,
  screenOf,
  toRect,
} from '../logic/geometry';
import { MAX_FRIENDS_ON_PHONES, placeOn } from '../logic/scene-ops';

export const MAX_TOTAL_BYTES = 200 * 1024;

export type SceneCheck = {
  kind: 'error' | 'warning';
  /** Under `scenes.checks`. */
  text: string;
  /** File of the picture the text names. */
  image?: string;
  friendId?: string;
  size?: ScreenSize;
  kilobytes?: number;
};

export type SceneToCheck = {
  scene: SceneDraft;
  name: SceneName;
  /** Files the media library has. */
  knownFiles: ReadonlySet<string>;
  totalBytes: number;
  /** Measured in the kids app, one after another. */
  layouts: ReadonlyMap<ScreenSize, SceneLayout>;
};

/** The head, without the air beside it. */
const faceOf = ({ x, y, width, height }: Rect): Rect => ({
  x: x + width * 0.2,
  y: y + height * 0.12,
  width: width * 0.6,
  height: height * 0.33,
});

/** Errors stop publishing; warnings only tell. The server checks its own part again. */
export function checkScene({
  scene,
  name,
  knownFiles,
  totalBytes,
  layouts,
}: SceneToCheck): SceneCheck[] {
  const checks: SceneCheck[] = [];
  const add = (kind: SceneCheck['kind'], text: string, more: Partial<SceneCheck> = {}) =>
    checks.push({ kind, text, ...more });

  if (!name.en.trim() || !name.vi.trim()) add('error', 'missingName');
  if (!scene.background) add('error', 'missingBackground');
  for (const image of sceneImages(scene)) {
    const friendId = scene.friends.find((friend) => friend.image === image)?.id;
    if (!knownFiles.has(image)) add('error', 'missingPicture', { image, friendId });
  }
  if (totalBytes > MAX_TOTAL_BYTES)
    add('error', 'tooLarge', { kilobytes: Math.ceil(totalBytes / 1024) });
  if (scene.friends.filter(({ phonePlace }) => phonePlace).length > MAX_FRIENDS_ON_PHONES)
    add('error', 'tooManyOnPhones', { size: 'phone' });
  for (const [size, layout] of layouts) checks.push(...checkPlaces(scene, size, layout));
  if (
    scene.cheer.kind === 'none' &&
    !scene.cheer.crossing &&
    scene.friends.every(({ move }) => move === 'none')
  )
    add('warning', 'nothingMoves');

  return checks.sort((a, b) => Number(a.kind === 'warning') - Number(b.kind === 'warning'));
}

function checkPlaces(scene: SceneDraft, size: ScreenSize, layout: SceneLayout): SceneCheck[] {
  const { playArea, card, nunu } = layout;
  const screen = screenOf(layout);
  return scene.friends.flatMap((friend): SceneCheck[] => {
    const place = placeOn(friend, screen);
    if (!place) return [];
    const about = { image: friend.image, friendId: friend.id, size };
    const rect = toRect(place, playArea);
    if (!overlaps(rect, playArea)) return [{ kind: 'error', text: 'outside', ...about }];
    const covered = coveredByCard(rect, card);
    if (covered === 'fully') return [{ kind: 'error', text: 'hidden', ...about }];
    return [
      ...(covered === 'partly'
        ? [{ kind: 'warning' as const, text: 'partlyHidden', ...about }]
        : []),
      ...(overlaps(rect, faceOf(nunu))
        ? [{ kind: 'warning' as const, text: 'coversNunu', ...about }]
        : []),
    ];
  });
}
