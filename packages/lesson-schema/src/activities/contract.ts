import type { z } from 'zod';

/** Reports a problem at a place inside the activity. */
export type Report = (path: (string | number)[], message: string) => void;

export type AnswerRules<TActivity, TAnswer> = {
  emptyAnswer: (activity: TActivity) => TAnswer;
  isComplete: (activity: TActivity, answer: TAnswer) => boolean;
  isCorrect: (activity: TActivity, answer: TAnswer) => boolean;
};

/** What the player needs to know about a question format. Its view is in the kids app. */
export type ActivityFormat<TSchema extends z.ZodObject = z.ZodObject, TAnswer = unknown> = {
  schema: TSchema;
  /** Rules between fields, which the schema alone cannot express. */
  findProblems: (activity: z.infer<TSchema>, report: Report) => void;
  answer: AnswerRules<z.infer<TSchema>, TAnswer>;
};

export function defineFormat<TSchema extends z.ZodObject, TAnswer>(
  format: ActivityFormat<TSchema, TAnswer>,
): ActivityFormat<TSchema, TAnswer> {
  return format;
}
