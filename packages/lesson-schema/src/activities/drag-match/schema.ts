import { z } from 'zod';

import { itemSchema } from '../../item';
import { activityBaseShape } from '../base';

export const dragPairSchema = z.object({
  id: z.string().min(1),
  item: itemSchema,
  target: itemSchema,
});

export const dragMatchSchema = z.object({
  ...activityBaseShape,
  type: z.literal('drag-match'),
  pairs: z.array(dragPairSchema).min(2).max(4),
});

export type DragPair = z.infer<typeof dragPairSchema>;
export type DragMatchActivity = z.infer<typeof dragMatchSchema>;
