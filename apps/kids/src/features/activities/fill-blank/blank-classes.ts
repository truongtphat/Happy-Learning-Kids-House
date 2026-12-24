import { PLACE_MARK_CLASSES, type PlaceMark } from '../shared/place-tile';

/** One size for the sentence, its blanks and the tiles, so no answer stands out. */
export const BLANK_TEXT_CLASSES =
  'text-[clamp(1.5rem,min(5cqw,8cqh),2.25rem)] sideways-phone:text-[1.25rem]';

export function blankClasses(isFilled: boolean, mark: PlaceMark): string {
  const state = isFilled ? PLACE_MARK_CLASSES[mark] : 'border-dashed border-primary bg-card';
  return `relative my-1 inline-grid min-h-14 place-items-center rounded-2xl border-3 px-2 align-middle leading-none sideways-phone:my-0.5 ${state}`;
}

/** Room for the longest answer: nothing jumps when a blank is filled, and its size tells nothing. */
export function blankWidth(texts: readonly string[]): string {
  const longest = Math.max(...texts.map((text) => text.normalize('NFC').length));
  return `max(3.5rem, calc(${longest} * 0.9ch + 1.375rem))`;
}
