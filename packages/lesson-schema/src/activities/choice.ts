import { z } from 'zod';

import { itemSchema } from '../item';

export const choiceSchema = itemSchema.extend({
  id: z.string().min(1),
  correct: z.boolean().optional(),
});

export type Choice = z.infer<typeof choiceSchema>;
