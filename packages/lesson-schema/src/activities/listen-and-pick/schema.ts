import { z } from 'zod';

import { audioSlotSchema } from '../../audio';
import { localizedTextSchema } from '../../localized-text';
import { activityBaseShape } from '../base';
import { choiceSchema } from '../choice';

export const listenAndPickSchema = z.object({
  ...activityBaseShape,
  type: z.literal('listen-and-pick'),
  targetAudio: audioSlotSchema,
  targetCaption: localizedTextSchema,
  choices: z.array(choiceSchema).min(2).max(4),
});

export type ListenAndPickActivity = z.infer<typeof listenAndPickSchema>;
