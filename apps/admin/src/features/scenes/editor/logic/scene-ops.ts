import {
  type Cheer,
  MAX_FRIENDS,
  type Outfit,
  type SceneDraft,
  type SceneFriend,
  type ScenePlace,
} from '@dreamylearn/lesson-schema';

/** Computers and sideways tablets share the wide place; phones and upright tablets the other. */
export type Screen = 'wide' | 'phone';

export const MIN_WIDTH = 2;
export const MAX_WIDTH = 40;
export const MAX_FRIENDS_ON_PHONES = 2;
const MIN_POSITION = -10;
const MAX_POSITION = 110;

// Beside Nunu, clear of the card. A new friend takes the first free one.
const WIDE_PLACES: readonly ScenePlace[] = [
  { x: 29, bottom: 13.7, width: 8.5 },
  { x: 1, bottom: 8, width: 8.5 },
  { x: 29, bottom: 45, width: 8.5 },
  { x: 1, bottom: 45, width: 8.5 },
  { x: 29, bottom: 72, width: 8.5 },
  { x: 1, bottom: 72, width: 8.5 },
];
const PHONE_PLACES: readonly ScenePlace[] = [
  { x: 64, bottom: 5, width: 21.5 },
  { x: 40, bottom: 5, width: 21.5 },
];

const round = (value: number) => Math.round(value * 10) / 10;
const limit = (value: number, min: number, max: number) =>
  round(Math.min(max, Math.max(min, value)));
const limitPosition = (value: number) => limit(value, MIN_POSITION, MAX_POSITION);

export const placeOn = (friend: SceneFriend, screen: Screen): ScenePlace | undefined =>
  screen === 'wide' ? friend.place : friend.phonePlace;

const isNear = (a: ScenePlace, b: ScenePlace) =>
  Math.abs(a.x - b.x) < b.width / 2 && Math.abs(a.bottom - b.bottom) < b.width;

function freePlace(places: readonly ScenePlace[], taken: readonly ScenePlace[]): ScenePlace {
  const free = places.find((place) => !taken.some((other) => isNear(other, place)));
  return { ...(free ?? places[0]!) };
}

const freePhonePlace = (friends: readonly SceneFriend[]) =>
  freePlace(
    PHONE_PLACES,
    friends.flatMap(({ phonePlace }) => phonePlace ?? []),
  );

function changeFriend(
  scene: SceneDraft,
  id: string,
  change: (friend: SceneFriend) => SceneFriend,
): SceneDraft {
  return {
    ...scene,
    friends: scene.friends.map((friend) => (friend.id === id ? change(friend) : friend)),
  };
}

function changePlace(
  scene: SceneDraft,
  id: string,
  screen: Screen,
  change: (place: ScenePlace) => ScenePlace,
): SceneDraft {
  return changeFriend(scene, id, (friend) => {
    const place = placeOn(friend, screen);
    if (!place) return friend;
    return { ...friend, [screen === 'wide' ? 'place' : 'phonePlace']: change(place) };
  });
}

export const canAddFriend = (scene: SceneDraft) => scene.friends.length < MAX_FRIENDS;

export function addFriend(scene: SceneDraft, image: string): SceneDraft {
  if (!canAddFriend(scene)) return scene;
  const { friends } = scene;
  let number = 1;
  while (friends.some(({ id }) => id === `f${number}`)) number += 1;
  const onPhones = friends.filter(({ phonePlace }) => phonePlace).length;
  const friend: SceneFriend = {
    id: `f${number}`,
    image,
    place: freePlace(
      WIDE_PLACES,
      friends.map(({ place }) => place),
    ),
    ...(onPhones < MAX_FRIENDS_ON_PHONES ? { phonePlace: freePhonePlace(friends) } : {}),
    turn: 0,
    flip: false,
    move: 'none',
  };
  return { ...scene, friends: [...friends, friend] };
}

export const removeFriend = (scene: SceneDraft, id: string): SceneDraft => ({
  ...scene,
  friends: scene.friends.filter((friend) => friend.id !== id),
});

export function moveFriend(
  scene: SceneDraft,
  id: string,
  to: { x: number; bottom: number },
  screen: Screen,
): SceneDraft {
  return changePlace(scene, id, screen, ({ width }) => ({
    x: limitPosition(to.x),
    bottom: limitPosition(to.bottom),
    width,
  }));
}

/** The feet stay where they are: the friend grows to both sides and upwards. */
export function resizeFriend(
  scene: SceneDraft,
  id: string,
  width: number,
  screen: Screen,
): SceneDraft {
  return changePlace(scene, id, screen, (place) => {
    const next = limit(width, MIN_WIDTH, MAX_WIDTH);
    return { ...place, x: limitPosition(place.x + (place.width - next) / 2), width: next };
  });
}

/** Any angle is fine: 190° is stored as -170°. */
export function turnFriend(scene: SceneDraft, id: string, degrees: number): SceneDraft {
  const turn = round(((((degrees + 180) % 360) + 360) % 360) - 180);
  return changeFriend(scene, id, (friend) => ({ ...friend, turn }));
}

export const mirrorFriend = (scene: SceneDraft, id: string): SceneDraft =>
  changeFriend(scene, id, (friend) => ({ ...friend, flip: !friend.flip }));

export const setMovement = (scene: SceneDraft, id: string, move: SceneFriend['move']): SceneDraft =>
  changeFriend(scene, id, (friend) => ({ ...friend, move }));

/** Later friends are drawn over earlier ones. */
export function orderFriend(
  scene: SceneDraft,
  id: string,
  direction: 'forward' | 'back',
): SceneDraft {
  const from = scene.friends.findIndex((friend) => friend.id === id);
  const to = from + (direction === 'forward' ? 1 : -1);
  const friend = scene.friends[from];
  const other = scene.friends[to];
  if (!friend || !other) return scene;
  const friends = [...scene.friends];
  friends[from] = other;
  friends[to] = friend;
  return { ...scene, friends };
}

export function showOnPhones(scene: SceneDraft, id: string, shown: boolean): SceneDraft {
  return changeFriend(scene, id, ({ phonePlace, ...friend }) =>
    shown ? { ...friend, phonePlace: phonePlace ?? freePhonePlace(scene.friends) } : friend,
  );
}

export const setOutfit = (scene: SceneDraft, change: Partial<Outfit>): SceneDraft => ({
  ...scene,
  outfit: { ...scene.outfit, ...change },
});

export const setCheerKind = (scene: SceneDraft, kind: Cheer['kind']): SceneDraft => ({
  ...scene,
  cheer: { ...scene.cheer, kind },
});

export const setCrossing = (scene: SceneDraft, image: string | undefined): SceneDraft => ({
  ...scene,
  cheer: { kind: scene.cheer.kind, ...(image ? { crossing: image } : {}) },
});

export function setBackground(scene: SceneDraft, image: string | undefined): SceneDraft {
  const next = { ...scene, background: image };
  if (!image) delete next.background;
  return next;
}
