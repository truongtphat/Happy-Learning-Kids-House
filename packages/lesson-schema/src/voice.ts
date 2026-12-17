import { z } from 'zod';

import { languageSchema } from './pack-manifest';

export const voiceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  language: languageSchema,
  accent: z.enum(['en-US', 'en-GB', 'vi-VN']),
  kind: z.enum(['human', 'tts']),
});
export type Voice = z.infer<typeof voiceSchema>;
