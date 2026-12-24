import type { LocalizedText } from '@dreamylearn/language';
import { z } from 'zod';

// English is the default language, so it is required; Vietnamese is optional.
// Not a record of all languages: a record would refuse an unknown language, this drops it.
export const localizedTextSchema = z.object({
  en: z.string().min(1),
  vi: z.string().min(1).optional(),
}) satisfies z.ZodType<LocalizedText>;
