import { type Language, localize } from '@dreamylearn/language';
import type { Item } from '@dreamylearn/lesson-schema';

export function itemName(item: Item, language: Language): string {
  return localize(item.label, language);
}
