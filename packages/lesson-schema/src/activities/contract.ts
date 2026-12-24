import type { Language } from '@dreamylearn/language';
import type { z } from 'zod';

/** Reports a problem at a place inside the activity. */
export type Report = (path: (string | number)[], message: string) => void;

/** What may help after a wrong try. The player has a sentence for each kind. */
export type RetryHelp =
  | { kind: 'missing'; count: number }
  /** The view marks what is wrong. */
  | { kind: 'look-again' }
  /** Right but for the marks on its letters. */
  | { kind: 'marks' };

export type AnswerRules<TActivity, TAnswer> = {
  emptyAnswer: (activity: TActivity) => TAnswer;
  isComplete: (activity: TActivity, answer: TAnswer) => boolean;
  /** The language is the one of the question and its answers. */
  isCorrect: (activity: TActivity, answer: TAnswer, language: Language) => boolean;
  retryHelp?: (activity: TActivity, answer: TAnswer, language: Language) => RetryHelp | undefined;
  /** No right or wrong: the player neither counts nor records such an answer. */
  isOwnWords?: (activity: TActivity) => boolean;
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
