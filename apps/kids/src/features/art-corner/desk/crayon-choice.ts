import type { ArtCorner } from '@dreamylearn/lesson-schema';

import type { Crayon } from '../engine/crayon';

export type CrayonChoice = { boxId: string; color: string; size: number; erasing: boolean };

type Crayons = Pick<ArtCorner, 'boxes' | 'sizes'>;

// Until the app is closed, the next picture starts with the crayon used last.
let lastChoice: CrayonChoice | undefined;

export function rememberChoice(choice: CrayonChoice): void {
  lastChoice = choice;
}

/** The last crayon, or the first one when the Studio took it away in the meantime. */
export function startChoice({ boxes, sizes }: Crayons, last = lastChoice): CrayonChoice {
  const box = boxes.find(({ id }) => id === last?.boxId) ?? boxes[0]!;
  return {
    boxId: box.id,
    color: last && box.colors.includes(last.color) ? last.color : box.colors[0]!,
    size: Math.min(last?.size ?? Math.floor(sizes.length / 2), sizes.length - 1),
    erasing: false,
  };
}

export function crayonOf({ color, size, erasing }: CrayonChoice, sizes: readonly number[]): Crayon {
  return { color, size: sizes[size]!, erasing };
}
