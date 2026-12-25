import type { ScenePlace } from '@dreamylearn/lesson-schema';

import type { Screen } from './scene-ops';

export type Rect = Pick<DOMRectReadOnly, 'x' | 'y' | 'width' | 'height'>;
export type SceneLayout = { playArea: Rect; card: Rect; nunu: Rect };
export type Covered = 'no' | 'partly' | 'fully';

/** Browsers round sizes, so touching edges may overlap by a fraction. */
const TOLERANCE_PX = 1;

const round = (value: number) => Math.round(value * 10) / 10;
const percent = (part: number, whole: number) => round((part / whole) * 100);

export function toPlace(rect: Rect, playArea: Rect): ScenePlace {
  return {
    x: percent(rect.x - playArea.x, playArea.width),
    bottom: percent(playArea.y + playArea.height - (rect.y + rect.height), playArea.height),
    width: percent(rect.width, playArea.width),
  };
}

/** Friends are drawn in a square. */
export function toRect(place: ScenePlace, playArea: Rect): Rect {
  const size = (place.width / 100) * playArea.width;
  return {
    x: playArea.x + (place.x / 100) * playArea.width,
    y: playArea.y + playArea.height * (1 - place.bottom / 100) - size,
    width: size,
    height: size,
  };
}

function overlap(a: Rect, b: Rect) {
  return {
    width: Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x),
    height: Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y),
  };
}

export function overlaps(a: Rect, b: Rect): boolean {
  const { width, height } = overlap(a, b);
  return width > TOLERANCE_PX && height > TOLERANCE_PX;
}

export function coveredByCard(friend: Rect, card: Rect): Covered {
  if (!overlaps(friend, card)) return 'no';
  const { width, height } = overlap(friend, card);
  const isInside = width >= friend.width - TOLERANCE_PX && height >= friend.height - TOLERANCE_PX;
  return isInside ? 'fully' : 'partly';
}

/** The kids app decides by its own size; this reads the result: is the card beside Nunu or above? */
export const screenOf = ({ card, nunu }: SceneLayout): Screen =>
  card.x > nunu.x + nunu.width / 2 ? 'wide' : 'phone';
