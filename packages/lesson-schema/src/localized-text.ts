import { z } from 'zod';

// English is the default language, so it is required; Vietnamese is optional.
export const localizedTextSchema = z.object({
  en: z.string().min(1),
  vi: z.string().min(1).optional(),
});

export type LocalizedText = z.infer<typeof localizedTextSchema>;
