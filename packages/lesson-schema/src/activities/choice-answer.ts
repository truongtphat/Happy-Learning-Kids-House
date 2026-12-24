import type { Choice } from './choice';
import type { AnswerRules } from './contract';

/** The id of the chosen tile. */
export type ChoiceAnswer = string | null;

export const singleChoiceAnswer: AnswerRules<{ choices: Choice[] }, ChoiceAnswer> = {
  emptyAnswer: () => null,
  isComplete: (_activity, answer) => answer !== null,
  isCorrect: ({ choices }, answer) =>
    choices.some((choice) => choice.id === answer && choice.correct === true),
};
