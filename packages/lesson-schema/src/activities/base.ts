import { z } from 'zod';

import { audioSlotSchema } from '../audio';
import { localizedTextSchema } from '../localized-text';

export const feedbackSchema = z.object({
  correct: localizedTextSchema,
  retry: localizedTextSchema,
});

export const activityBaseShape = {
  id: z.string().min(1),
  prompt: localizedTextSchema,
  promptAudio: audioSlotSchema.optional(),
  hint: localizedTextSchema.optional(),
  feedback: feedbackSchema,
};
