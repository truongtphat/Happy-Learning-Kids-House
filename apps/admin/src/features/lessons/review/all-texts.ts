import { type Language, LANGUAGES } from '@dreamylearn/language';

import { fieldOf } from './content-leaves';

/** A text without languages is the same for every child: a letter, a number, an English word. */
export type TextEntry = { path: string; texts: Partial<Record<Language, string>> | string };

/** Fields the server allows only fixed or technical values in. Any other field is shown, also one we do not know. */
const NOT_TEXT = new Set([
  'id',
  'type',
  'image',
  'schemaVersion',
  'lessonId',
  'island',
  'contentLanguage',
  'curriculum_framework',
  'curriculum_level',
  'curriculum_code',
  'choices_id',
  'choices_image',
  'object_image',
  'pairs_id',
  'pairs_item_image',
  'pairs_target_image',
  'items_id',
  'items_image',
  'items_group',
  'groups_id',
  'blanks_id',
  'input',
  'thinkingPose',
]);

const isLanguage = (key: string): key is Language => (LANGUAGES as readonly string[]).includes(key);

const asText = (value: unknown): string =>
  Array.isArray(value) ? value.map(String).join(' / ') : String(value);

/** Every text in the content, in its order, also those a child rarely sees. */
export function textsOf(value: unknown, path = ''): TextEntry[] {
  if (typeof value === 'string') return NOT_TEXT.has(fieldOf(path)) ? [] : [{ path, texts: value }];
  if (value === null || typeof value !== 'object') return [];
  const entries = Object.entries(value);
  const isTranslated =
    entries.length > 0 &&
    entries.every(
      ([key, text]) =>
        isLanguage(key) &&
        (typeof text === 'string' ||
          (Array.isArray(text) && text.every((each) => typeof each === 'string'))),
    );
  if (isTranslated) {
    return [{ path, texts: Object.fromEntries(entries.map(([key, text]) => [key, asText(text)])) }];
  }
  return entries.flatMap(([key, child]) => textsOf(child, path === '' ? key : `${path}.${key}`));
}
