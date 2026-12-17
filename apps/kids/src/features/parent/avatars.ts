export const AVATAR_IDS = [
  'fox',
  'bear',
  'rabbit',
  'owl',
  'cat',
  'dog',
  'turtle',
  'panda',
] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

export const AVATAR_EMOJI: Record<AvatarId, string> = {
  fox: '🦊',
  bear: '🐻',
  rabbit: '🐰',
  owl: '🦉',
  cat: '🐱',
  dog: '🐶',
  turtle: '🐢',
  panda: '🐼',
};

export const PICTURE_IDS = [
  'sun',
  'moon',
  'star',
  'cloud',
  'tree',
  'fish',
  'bird',
  'flower',
] as const;
export type PictureId = (typeof PICTURE_IDS)[number];

export const PICTURE_EMOJI: Record<PictureId, string> = {
  sun: '☀️',
  moon: '🌙',
  star: '⭐',
  cloud: '☁️',
  tree: '🌳',
  fish: '🐟',
  bird: '🐦',
  flower: '🌸',
};

export const MAX_CHILDREN = 6;
export const PIN_LENGTH = 3;
