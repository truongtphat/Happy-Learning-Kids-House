import type { Item } from '@dreamylearn/lesson-schema';

import type { Language } from '../../../shared/i18n/i18n';
import { localize } from '../../../shared/i18n/localize';

export function itemName(item: Item, language: Language): string {
  return localize(item.label, language);
}
