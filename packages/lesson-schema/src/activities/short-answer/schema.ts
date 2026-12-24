import { z } from 'zod';

import { activityBaseShape } from '../base';

export const MAX_ACCEPTED = 8;
export const MAX_ANSWER_LENGTH = 40;
export const MAX_OWN_WORDS_LENGTH = 120;
/** Longer ones do not fit under the field on a phone held sideways. */
export const MAX_SAMPLE_LENGTH = 60;

const sampleTextSchema = z.string().min(1).max(MAX_SAMPLE_LENGTH);

const answersSchema = z
  .array(z.string().trim().min(1).max(MAX_ANSWER_LENGTH))
  .min(1)
  .max(MAX_ACCEPTED);

export const acceptedAnswersSchema = z.object({
  en: answersSchema,
  vi: answersSchema.optional(),
});

export const shortAnswerSchema = z.object({
  ...activityBaseShape,
  type: z.literal('short-answer'),
  image: z.string().min(1).optional(),
  /** What counts as right. Without it the child answers in their own words. */
  accepted: acceptedAnswersSchema.optional(),
  /** Own words: one possible answer, shown afterwards. */
  sample: z.object({ en: sampleTextSchema, vi: sampleTextSchema.optional() }).optional(),
});

export type AcceptedAnswers = z.infer<typeof acceptedAnswersSchema>;
export type ShortAnswerActivity = z.infer<typeof shortAnswerSchema>;
