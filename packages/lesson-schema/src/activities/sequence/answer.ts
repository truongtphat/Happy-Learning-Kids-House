import type { AnswerRules } from '../contract';
import type { SequenceActivity } from './schema';

/** Item ids in the order the child chose. */
export type SequenceAnswer = string[];

export const sequenceAnswer: AnswerRules<SequenceActivity, SequenceAnswer> = {
  emptyAnswer: () => [],
  isComplete: ({ items }, answer) => answer.length === items.length,
  isCorrect: ({ items }, answer) =>
    answer.length === items.length && items.every((item, index) => answer[index] === item.id),
};
