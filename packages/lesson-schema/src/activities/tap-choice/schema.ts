import { z } from 'zod';

import { activityBaseShape } from '../base';
import { choiceSchema } from '../choice';

export const tapChoiceSchema = z.object({
  ...activityBaseShape,
  type: z.literal('tap-choice'),
  choices: z.array(choiceSchema).min(2).max(4),
});

export type TapChoiceActivity = z.infer<typeof tapChoiceSchema>;
