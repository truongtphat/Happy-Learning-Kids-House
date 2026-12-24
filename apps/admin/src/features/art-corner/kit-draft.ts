import {
  crayonColorSchema,
  MAX_CRAYON_BOXES,
  MAX_CRAYON_SIZES,
  MAX_CRAYONS_PER_BOX,
  MIN_CRAYON_SIZES,
  THICKEST_CRAYON,
  THINNEST_CRAYON,
} from '@dreamylearn/lesson-schema';

import type { CrayonBox, CrayonKit } from './art-corner-api';

const NEW_COLOR = '#4fb3ad';
const NEXT_SIZE_STEP = 20;

export const canAddBox = ({ boxes }: CrayonKit) => boxes.length < MAX_CRAYON_BOXES;
export const canAddColor = ({ colors }: CrayonBox) => colors.length < MAX_CRAYONS_PER_BOX;
export const canRemoveColor = ({ colors }: CrayonBox) => colors.length > 1;
export const canAddSize = ({ sizes }: CrayonKit) => sizes.length < MAX_CRAYON_SIZES;
export const canRemoveSize = ({ sizes }: CrayonKit) => sizes.length > MIN_CRAYON_SIZES;

/** Children need at least one box. */
export function isLastShownBox({ boxes }: CrayonKit, box: CrayonBox): boolean {
  return box.shown && boxes.filter(({ shown }) => shown).length === 1;
}

/** A new box waits hidden until it has its names. */
export function addBox(kit: CrayonKit, id: string): CrayonKit {
  if (!canAddBox(kit)) return kit;
  const box = { id, name: { en: '', vi: '' }, colors: [NEW_COLOR], shown: false };
  return { ...kit, boxes: [...kit.boxes, box] };
}

export function changeBox(kit: CrayonKit, id: string, change: Partial<CrayonBox>): CrayonKit {
  return { ...kit, boxes: kit.boxes.map((box) => (box.id === id ? { ...box, ...change } : box)) };
}

export function removeBox(kit: CrayonKit, id: string): CrayonKit {
  return { ...kit, boxes: kit.boxes.filter((box) => box.id !== id) };
}

export function addColor(box: CrayonBox): string[] {
  return canAddColor(box) ? [...box.colors, NEW_COLOR] : box.colors;
}

/** `D8433B` and `#d8433b` are the same color; anything else is refused. */
export function readColor(text: string): string | undefined {
  const color = `#${text.trim().replace(/^#/, '').toLowerCase()}`;
  return crayonColorSchema.safeParse(color).success ? color : undefined;
}

/** A size stops before its neighbors: sizes always go from thin to thick. */
export function changeSize(sizes: readonly number[], index: number, size: number): number[] {
  const min = index === 0 ? THINNEST_CRAYON : sizes[index - 1]! + 1;
  const max = index === sizes.length - 1 ? THICKEST_CRAYON : sizes[index + 1]! - 1;
  return replaceAt(sizes, index, Math.min(Math.max(size, min), max));
}

/** One thicker than all others, or one in the widest gap when there is no room above. */
export function addSize(sizes: number[]): number[] {
  const thickest = sizes.at(-1)!;
  if (thickest < THICKEST_CRAYON) {
    return [...sizes, Math.min(thickest + NEXT_SIZE_STEP, THICKEST_CRAYON)];
  }
  const gaps = sizes.slice(1).map((size, index) => size - sizes[index]!);
  const widest = gaps.indexOf(Math.max(...gaps));
  const middle = Math.round((sizes[widest]! + sizes[widest + 1]!) / 2);
  return [...sizes.slice(0, widest + 1), middle, ...sizes.slice(widest + 1)];
}

/** Why the crayons cannot be saved yet, as a text key. */
export function kitProblem({ boxes }: CrayonKit): string | undefined {
  if (!boxes.some(({ shown }) => shown)) return 'artCorner.errors.noVisibleBox';
  const waitsForName = boxes.some(
    ({ shown, name }) => shown && !(name.en.trim() && name.vi.trim()),
  );
  return waitsForName ? 'artCorner.errors.missingName' : undefined;
}

export function replaceAt<T>(list: readonly T[], index: number, value: T): T[] {
  return list.map((each, other) => (other === index ? value : each));
}
