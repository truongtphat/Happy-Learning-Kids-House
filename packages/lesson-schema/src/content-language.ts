import { z } from 'zod';

/** The language a level teaches in; without it the island decides (see the bilingual model). */
export const contentLanguageSchema = z.enum(['en', 'vi']);
export type ContentLanguage = z.infer<typeof contentLanguageSchema>;
