import { describe, expect, it } from 'vitest';

import { CHEER_KINDS, HEAD_ITEMS, sceneImages, sceneRefSchema } from './scene';
import { buildScene } from './testing/build-scene';
import { validateScene } from './validate';

const [bird] = buildScene().friends;
if (!bird) throw new Error('the example scene needs a friend');

describe('scene', () => {
  it('accepts the example', () => {
    expect(validateScene(buildScene())).toEqual({ ok: true, value: buildScene() });
  });

  it('fills in turn and flip', () => {
    const plainBird = { id: 'f1', image: 'bird.webp', place: bird.place, move: 'hop' };
    const result = validateScene({ ...buildScene(), friends: [plainBird] });
    expect(result.ok && result.value.friends[0]).toMatchObject({ turn: 0, flip: false });
  });

  it('accepts a scene without friends and a friend hidden on phones', () => {
    const wideOnly = { ...bird, phonePlace: undefined };
    expect(validateScene(buildScene({ friends: [] })).ok).toBe(true);
    expect(validateScene(buildScene({ friends: [wideOnly] })).ok).toBe(true);
  });

  it.each(HEAD_ITEMS)('accepts the head item %s', (head) => {
    expect(validateScene(buildScene({ outfit: { ...buildScene().outfit, head } })).ok).toBe(true);
  });

  it.each(CHEER_KINDS)('accepts the cheer %s', (kind) => {
    expect(validateScene(buildScene({ cheer: { kind } })).ok).toBe(true);
  });

  it.each([
    ['movement', { friends: [{ ...bird, move: 'explode' }] }],
    ['scarf color', { outfit: { head: 'none', scarf: 'neon', backpack: 'blue' } }],
    ['head item', { outfit: { head: 'crown', scarf: 'teal', backpack: 'blue' } }],
    ['cheer', { cheer: { kind: 'fireworks' } }],
  ])('refuses an unknown %s', (_name, change) => {
    expect(validateScene({ ...buildScene(), ...change }).ok).toBe(false);
  });

  it.each(['../x.webp', 'art/x.webp', 'https://example.com/x.webp', 'x.png', 'x.svg', ''])(
    'refuses the picture name "%s"',
    (image) => {
      expect(validateScene(buildScene({ background: image })).ok).toBe(false);
      expect(validateScene(buildScene({ friends: [{ ...bird, image }] })).ok).toBe(false);
      expect(validateScene(buildScene({ cheer: { kind: 'none', crossing: image } })).ok).toBe(
        false,
      );
    },
  );

  it.each([
    { x: -11, bottom: 0, width: 10 },
    { x: 0, bottom: 111, width: 10 },
    { x: 0, bottom: 0, width: 1 },
    { x: 0, bottom: 0, width: 41 },
    { x: Number.NaN, bottom: 0, width: 10 },
  ])('refuses the place %o', (place) => {
    expect(validateScene(buildScene({ friends: [{ ...bird, place }] })).ok).toBe(false);
  });

  it('refuses a turn over half a circle', () => {
    expect(validateScene(buildScene({ friends: [{ ...bird, turn: 181 }] })).ok).toBe(false);
  });

  it('allows six friends, not seven', () => {
    const friends = Array.from({ length: 7 }, (_, index) => ({ ...bird, id: `f${index}` }));
    expect(validateScene(buildScene({ friends: friends.slice(0, 6) })).ok).toBe(true);
    expect(validateScene(buildScene({ friends })).ok).toBe(false);
  });

  it('refuses two friends with the same id', () => {
    const result = validateScene(buildScene({ friends: [bird, bird] }));
    expect(result.ok === false && result.errors.join('\n')).toContain('duplicate friend id');
  });

  it.each(['scenes', 'art-corner', 'catalog', 'Forest', '../forest', '-forest', 'a'.repeat(41)])(
    'refuses the scene id "%s"',
    (sceneId) => {
      expect(validateScene(buildScene({ sceneId })).ok).toBe(false);
      expect(sceneRefSchema.safeParse({ sceneId, version: 1 }).success).toBe(false);
    },
  );
});

describe('sceneImages', () => {
  it('lists each picture once, with the crossing one', () => {
    const scene = buildScene({
      friends: [bird, { ...bird, id: 'f2' }],
      cheer: { kind: 'bubbles', crossing: 'fish.webp' },
    });
    expect(sceneImages(scene)).toEqual(['background.webp', 'bird.webp', 'fish.webp']);
  });
});
