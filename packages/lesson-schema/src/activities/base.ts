import { z } from 'zod';

import { audioSlotSchema } from '../audio';
import { localizedTextSchema } from '../localized-text';

export const feedbackSchema = z.object({
  correct: localizedTextSchema,
  retry: localizedTextSchema,
});

/** What Nunu does while the child thinks. Left out: what fits the kind of activity. */
export const THINKING_POSES = [
  'think',
  'listen',
  'look',
  'count',
  'carry',
  'arrange',
  'point',
] as const;
export type ThinkingPose = (typeof THINKING_POSES)[number];

export const activityBaseShape = {
  id: z.string().min(1),
  prompt: localizedTextSchema,
  promptAudio: audioSlotSchema.optional(),
  hint: localizedTextSchema.optional(),
  feedback: feedbackSchema,
  thinkingPose: z.enum(THINKING_POSES).optional(),
};
