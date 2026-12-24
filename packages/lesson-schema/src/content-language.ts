import type { Language } from '@dreamylearn/language';

import { languageSchema } from './language';

/** The language a level teaches in; without it the island decides (see the bilingual model). */
export const contentLanguageSchema = languageSchema;
export type ContentLanguage = Language;
