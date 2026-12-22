import type { Choice } from '@dreamylearn/lesson-schema';

import type { Language } from '../../../shared/i18n/i18n';
import { itemName } from './item-name';

const COLUMNS = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' } as const;
const TWO_BY_TWO = 'grid-cols-2 @min-[33rem]:grid-cols-4';
const LONG_LABEL_LENGTH = 9;

/** One row, except four pictures or long words, which need 2 × 2 on a narrow activity area. */
export function gridColumns(choices: Choice[], language: Language): string {
  const needsRoom = choices.some(
    (choice) =>
      choice.image || choice.symbol || itemName(choice, language).length > LONG_LABEL_LENGTH,
  );
  if (choices.length === 4 && needsRoom) return TWO_BY_TWO;
  return COLUMNS[choices.length as 2 | 3 | 4] ?? 'grid-cols-4';
}
