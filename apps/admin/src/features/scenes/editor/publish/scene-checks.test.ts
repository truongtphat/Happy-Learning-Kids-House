import { buildScene, buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { describe, expect, it } from 'vitest';

import type { ScreenSize } from '../canvas/screen-sizes';
import type { SceneLayout } from '../logic/geometry';
import { checkScene, MAX_TOTAL_BYTES, type SceneToCheck } from './scene-checks';

const WIDE: SceneLayout = {
  playArea: { x: 0, y: 0, width: 1366, height: 660 },
  card: { x: 533, y: 4, width: 737, height: 640 },
  nunu: { x: 123, y: 160, width: 297, height: 451 },
};
const PHONE: SceneLayout = {
  playArea: { x: 0, y: 0, width: 390, height: 730 },
  card: { x: 10, y: 60, width: 370, height: 250 },
  nunu: { x: 16, y: 510, width: 132, height: 200 },
};
const [bird] = buildScene().friends;
const at = (x: number, bottom: number) => ({ ...bird!, place: { x, bottom, width: 8.5 } });

function check(change: Partial<SceneToCheck> = {}) {
  const checks = checkScene({
    scene: buildSceneDraft(),
    name: { en: 'Forest', vi: 'Rừng' },
    knownFiles: new Set(['background.webp', 'bird.webp']),
    totalBytes: 60 * 1024,
    layouts: new Map<ScreenSize, SceneLayout>([
      ['wide', WIDE],
      ['phone', PHONE],
    ]),
    ...change,
  });
  return checks.map(({ kind, text, size }) => [kind, text, size].filter(Boolean).join(' '));
}
const withFriends = (friends: (typeof bird)[]) => ({
  scene: buildSceneDraft({
    friends: friends.map((friend, index) => ({ ...friend!, id: `f${index}` })),
  }),
});

describe('checkScene', () => {
  it('finds nothing in a good scene', () => {
    expect(check()).toEqual([]);
  });

  it('needs both names, a background, and every picture', () => {
    expect(check({ name: { en: 'Forest', vi: ' ' } })).toEqual(['error missingName']);
    expect(check({ scene: buildSceneDraft({ background: undefined }) })).toEqual([
      'error missingBackground',
    ]);
    expect(check({ knownFiles: new Set(['background.webp']) })).toEqual(['error missingPicture']);
  });

  it('counts the size of all pictures together', () => {
    expect(check({ totalBytes: MAX_TOTAL_BYTES })).toEqual([]);
    expect(check({ totalBytes: MAX_TOTAL_BYTES + 1 })).toEqual(['error tooLarge']);
  });

  it('looks at the place on every screen', () => {
    expect(check(withFriends([at(105, 10)]))).toEqual(['error outside wide']);
    expect(check(withFriends([at(50, 40)]))).toEqual(['error hidden wide']);
    expect(check(withFriends([at(35, 14)]))).toEqual(['warning partlyHidden wide']);
    expect(check(withFriends([at(16, 50)]))).toEqual(['warning coversNunu wide']);
    const onPhone = { ...bird!, phonePlace: { x: 40, bottom: 75, width: 20 } };
    expect(check(withFriends([onPhone]))).toEqual(['error hidden phone']);
  });

  it('ignores the place of a friend that is hidden on phones', () => {
    expect(check(withFriends([{ ...bird!, phonePlace: undefined }]))).toEqual([]);
  });

  it('allows two friends on phones', () => {
    expect(check(withFriends([bird, bird]))).toEqual([]);
    expect(check(withFriends([bird, bird, bird]))).toEqual(['error tooManyOnPhones phone']);
  });

  it('warns, after the errors, when nothing moves', () => {
    const still = buildSceneDraft({
      background: undefined,
      friends: [{ ...bird!, move: 'none' }],
      cheer: { kind: 'none' },
    });
    expect(check({ scene: still })).toEqual(['error missingBackground', 'warning nothingMoves']);
  });
});
