import { z } from 'zod';

import { itemSchema } from '../../item';
import { activityBaseShape } from '../base';

export const sequenceItemSchema = itemSchema.extend({ id: z.string().min(1) });

// Items are listed in the correct order.
export const sequenceSchema = z.object({
  ...activityBaseShape,
  type: z.literal('sequence'),
  items: z.array(sequenceItemSchema).min(3).max(5),
});

export type SequenceItem = z.infer<typeof sequenceItemSchema>;
export type SequenceActivity = z.infer<typeof sequenceSchema>;
