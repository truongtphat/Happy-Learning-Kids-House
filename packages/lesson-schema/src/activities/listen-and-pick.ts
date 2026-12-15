import { z } from 'zod';

import { audioSlotSchema } from '../audio';
import { localizedTextSchema } from '../localized-text';
import { choiceSchema } from './choice';

export const listenAndPickSchema = z.object({
  id: z.string().min(1),
  type: z.literal('listen-and-pick'),
  prompt: localizedTextSchema,
  promptAudio: audioSlotSchema.optional(),
  targetAudio: audioSlotSchema,
  choices: z.array(choiceSchema).min(2).max(4),
  feedback: z.object({
    correct: localizedTextSchema,
    retry: localizedTextSchema,
  }),
});

export type ListenAndPickActivity = z.infer<typeof listenAndPickSchema>;
