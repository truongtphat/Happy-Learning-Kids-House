import type { Choice } from '@dreamylearn/lesson-schema';

import type { Language } from '../../../shared/i18n/i18n';
import { itemName } from './item-name';

const COLUMNS = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' } as const;
const TWO_BY_TWO = 'grid-cols-2 @min-[33rem]:grid-cols-4';
const TWO_BY_TWO_ON_A_CARD = 'grid-cols-2 @min-[54rem]:grid-cols-4 sideways-phone:grid-cols-4';
const STACKED = 'grid-cols-1 @min-[33rem]:grid-cols-3';
const LONG_LABEL_LENGTH = 9;
// The longest word that stays on one line in a quarter or a third of the smallest phone.
const QUARTER_WORD_LENGTH = 4;
const THIRD_WORD_LENGTH = 6;
// The longest word that stays on one line in a quarter of the card of a lesson with a scene.
const CARD_QUARTER_WORD_LENGTH = 7;

/** One row, except pictures and words that would not fit in it on a narrow activity area. */
export function gridColumns(choices: Choice[], language: Language): string {
  const names = choices.map((choice) => itemName(choice, language));
  const hasPictures = choices.some((choice) => choice.image || choice.symbol);
  const longestWord = Math.max(...names.flatMap((name) => name.split(/\s+/)).map((w) => w.length));
  if (choices.length === 4) {
    const needsRoom =
      hasPictures ||
      longestWord > QUARTER_WORD_LENGTH ||
      names.some((name) => name.length > LONG_LABEL_LENGTH);
    if (longestWord > CARD_QUARTER_WORD_LENGTH) return TWO_BY_TWO_ON_A_CARD;
    if (needsRoom) return TWO_BY_TWO;
  }
  if (choices.length === 3 && !hasPictures && longestWord > THIRD_WORD_LENGTH) return STACKED;
  return COLUMNS[choices.length as 2 | 3 | 4] ?? 'grid-cols-4';
}
