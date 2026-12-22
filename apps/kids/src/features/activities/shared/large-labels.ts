import type { Item } from '@dreamylearn/lesson-schema';

import type { Language } from '../../../shared/i18n/i18n';
import { itemName } from './item-name';

const LARGE_LABEL_LENGTH = 3;

/** Decided for the whole set: one answer in larger text than the others would stand out. */
export function hasLargeLabels(items: readonly Item[], language: Language): boolean {
  return items.every(
    (item) => !item.image && !item.symbol && itemName(item, language).length <= LARGE_LABEL_LENGTH,
  );
}
