import type { AnswerRules } from '../contract';
import type { CountObjectsActivity } from './schema';

export type CountAnswer = number | null;

export const countAnswer: AnswerRules<CountObjectsActivity, CountAnswer> = {
  emptyAnswer: () => null,
  isComplete: (_activity, answer) => answer !== null,
  isCorrect: ({ count }, answer) => answer === count,
};
