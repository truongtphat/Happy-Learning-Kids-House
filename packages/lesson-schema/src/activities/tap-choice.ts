import { z } from 'zod';

import { audioSlotSchema } from '../audio';
import { localizedTextSchema } from '../localized-text';
import { choiceSchema } from './choice';

export const tapChoiceSchema = z.object({
  id: z.string().min(1),
  type: z.literal('tap-choice'),
  prompt: localizedTextSchema,
  promptAudio: audioSlotSchema.optional(),
  choices: z.array(choiceSchema).min(2).max(4),
  feedback: z.object({
    correct: localizedTextSchema,
    retry: localizedTextSchema,
  }),
});

export type TapChoiceActivity = z.infer<typeof tapChoiceSchema>;
