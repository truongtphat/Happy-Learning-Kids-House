import { z } from 'zod';

import { activityBaseShape } from '../base';
import { choiceSchema } from '../choice';

export const multiChoiceSchema = z.object({
  ...activityBaseShape,
  type: z.literal('multi-choice'),
  choices: z.array(choiceSchema).min(3).max(6),
});

export type MultiChoiceActivity = z.infer<typeof multiChoiceSchema>;
