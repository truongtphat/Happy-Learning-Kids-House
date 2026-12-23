import type { Item } from '@dreamylearn/lesson-schema';

import type { Language } from '../../../shared/i18n/i18n';
import { itemName } from './item-name';

export type LabelSize = 'normal' | 'medium' | 'large';

const LARGE_LABEL_LENGTH = 3;
// Up to three in a row leave room for one longer word, such as "chuông" in a reading lesson.
const MEDIUM_COUNT = 3;
const MEDIUM_WORD = /^\S{1,6}$/;

/** Decided for the whole set: one answer in larger text than the others would stand out. */
export function labelSize(items: readonly Item[], language: Language): LabelSize {
  if (items.some((item) => item.image || item.symbol)) return 'normal';
  const names = items.map((item) => itemName(item, language));
  if (names.every((name) => name.length <= LARGE_LABEL_LENGTH)) return 'large';
  return items.length <= MEDIUM_COUNT && names.every((name) => MEDIUM_WORD.test(name))
    ? 'medium'
    : 'normal';
}
