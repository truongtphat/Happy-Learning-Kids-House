import { z } from 'zod';

import { itemLabelSchema, itemSchema } from '../../item';
import { activityBaseShape } from '../base';

export const sortGroupSchema = z.object({ id: z.string().min(1), label: itemLabelSchema });

export const sortItemSchema = itemSchema.extend({
  id: z.string().min(1),
  /** The id of the group it belongs to. */
  group: z.string().min(1),
});

export const sortGroupsSchema = z.object({
  ...activityBaseShape,
  type: z.literal('sort-groups'),
  groups: z.array(sortGroupSchema).min(2).max(3),
  items: z.array(sortItemSchema).min(3).max(8),
});

export type SortGroup = z.infer<typeof sortGroupSchema>;
export type SortItem = z.infer<typeof sortItemSchema>;
export type SortGroupsActivity = z.infer<typeof sortGroupsSchema>;
