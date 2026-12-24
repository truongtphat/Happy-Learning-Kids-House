import { z } from 'zod';

import { itemLabelSchema } from '../../item';
import { activityBaseShape } from '../base';

export const MAX_BLANKS = 3;
export const MIN_TILES = 2;
export const MAX_TILES = 6;

export const blankSchema = z.object({
  /** Stands in the text as `{id}`. */
  id: z.string().regex(/^[a-z0-9]+$/),
  answer: itemLabelSchema,
});

export const fillBlankSchema = z.object({
  ...activityBaseShape,
  type: z.literal('fill-blank'),
  /** Tiles with words or single letters, or a number pad. */
  input: z.enum(['words', 'letters', 'number']),
  image: z.string().min(1).optional(),
  text: itemLabelSchema,
  blanks: z.array(blankSchema).min(1).max(MAX_BLANKS),
  /** Wrong tiles beside the answers. */
  extra: z.array(itemLabelSchema).optional(),
});

export type Blank = z.infer<typeof blankSchema>;
export type FillBlankActivity = z.infer<typeof fillBlankSchema>;
export type BlankInput = FillBlankActivity['input'];
