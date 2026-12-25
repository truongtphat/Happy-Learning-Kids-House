import { sceneDraftSchema } from '@dreamylearn/lesson-schema';
import { buildSceneDraft } from '@dreamylearn/lesson-schema/testing/scene';
import { describe, expect, it } from 'vitest';

import {
  addFriend,
  canAddFriend,
  mirrorFriend,
  moveFriend,
  orderFriend,
  removeFriend,
  resizeFriend,
  setBackground,
  setCheerKind,
  setCrossing,
  setMovement,
  setOutfit,
  showOnPhones,
  turnFriend,
} from './scene-ops';

const scene = buildSceneDraft();
const bird = scene.friends[0]!;
const friendOf = (changed: typeof scene) => changed.friends[0]!;

describe('scene-ops', () => {
  it('adds friends with free places, two of them on phones, and refuses the seventh', () => {
    let full = buildSceneDraft({ friends: [] });
    for (let count = 0; count < 6; count += 1) full = addFriend(full, 'fox.webp');

    expect(full.friends.map(({ id }) => id)).toEqual(['f1', 'f2', 'f3', 'f4', 'f5', 'f6']);
    expect(new Set(full.friends.map(({ place }) => `${place.x} ${place.bottom}`)).size).toBe(6);
    const onPhones = full.friends.flatMap(({ phonePlace }) => phonePlace ?? []);
    expect(new Set(onPhones.map(({ x }) => x)).size).toBe(2);
    expect(sceneDraftSchema.safeParse(full).success).toBe(true);
    expect(canAddFriend(full)).toBe(false);
    expect(addFriend(full, 'fox.webp')).toBe(full);
  });

  it('gives a new friend an id that is free', () => {
    const two = addFriend(scene, 'fox.webp');
    expect(addFriend(removeFriend(two, 'f1'), 'owl.webp').friends.map(({ id }) => id)).toEqual([
      'f2',
      'f1',
    ]);
  });

  it('moves on one screen only, rounded and inside the limits', () => {
    const moved = moveFriend(scene, 'f1', { x: 12.345, bottom: 500 }, 'phone');
    expect(friendOf(moved).phonePlace).toEqual({ x: 12.3, bottom: 110, width: 21.5 });
    expect(friendOf(moved).place).toEqual(bird.place);
    expect(friendOf(moveFriend(scene, 'f1', { x: -50, bottom: 3 }, 'wide'))).toMatchObject({
      place: { x: -10, bottom: 3 },
      phonePlace: bird.phonePlace,
    });
  });

  it('keeps the feet in place when the size changes', () => {
    expect(friendOf(resizeFriend(scene, 'f1', 10.5, 'wide')).place).toEqual({
      x: 28,
      bottom: 13.7,
      width: 10.5,
    });
    expect(friendOf(resizeFriend(scene, 'f1', 0, 'wide')).place.width).toBe(2);
    expect(friendOf(resizeFriend(scene, 'f1', 99, 'wide')).place.width).toBe(40);
  });

  it('turns, mirrors and moves', () => {
    expect(friendOf(turnFriend(scene, 'f1', 190)).turn).toBe(-170);
    expect(friendOf(turnFriend(scene, 'f1', -12.34)).turn).toBe(-12.3);
    expect(friendOf(mirrorFriend(scene, 'f1')).flip).toBe(true);
    expect(friendOf(setMovement(scene, 'f1', 'swim')).move).toBe('swim');
  });

  it('changes the order one step at a time, and stops at the ends', () => {
    const two = addFriend(scene, 'fox.webp');
    expect(orderFriend(two, 'f1', 'forward').friends.map(({ id }) => id)).toEqual(['f2', 'f1']);
    expect(orderFriend(two, 'f1', 'back')).toBe(two);
    expect(orderFriend(two, 'f2', 'forward')).toBe(two);
  });

  it('hides a friend on phones and shows it again', () => {
    const hidden = showOnPhones(scene, 'f1', false);
    expect(friendOf(hidden)).not.toHaveProperty('phonePlace');
    expect(friendOf(moveFriend(hidden, 'f1', { x: 1, bottom: 1 }, 'phone'))).toEqual(
      friendOf(hidden),
    );
    expect(friendOf(showOnPhones(hidden, 'f1', true)).phonePlace).toBeDefined();
    expect(friendOf(showOnPhones(scene, 'f1', true)).phonePlace).toEqual(bird.phonePlace);
  });

  it('changes outfit, celebration and background', () => {
    expect(setOutfit(scene, { head: 'glasses' }).outfit).toEqual({
      ...scene.outfit,
      head: 'glasses',
    });
    const crossing = setCrossing(setCheerKind(scene, 'stars'), 'bird.webp');
    expect(crossing.cheer).toEqual({ kind: 'stars', crossing: 'bird.webp' });
    expect(setCrossing(crossing, undefined).cheer).toEqual({ kind: 'stars' });
    expect(setBackground(scene, 'sea.webp').background).toBe('sea.webp');
    expect(setBackground(scene, undefined)).not.toHaveProperty('background');
  });
});
