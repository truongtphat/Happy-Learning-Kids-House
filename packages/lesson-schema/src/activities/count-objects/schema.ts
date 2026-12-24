import { z } from 'zod';

import { itemSchema } from '../../item';
import { activityBaseShape } from '../base';

export const countObjectsSchema = z.object({
  ...activityBaseShape,
  type: z.literal('count-objects'),
  object: itemSchema,
  count: z.number().int().min(1).max(10),
  choices: z.array(z.number().int().min(0).max(20)).min(2).max(4),
});

export type CountObjectsActivity = z.infer<typeof countObjectsSchema>;
