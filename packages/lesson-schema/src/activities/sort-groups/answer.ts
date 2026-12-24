import type { AnswerRules } from '../contract';
import type { SortGroupsActivity } from './schema';

/** Item id → group id. */
export type SortGroupsAnswer = Record<string, string>;

export const sortGroupsAnswer: AnswerRules<SortGroupsActivity, SortGroupsAnswer> = {
  emptyAnswer: () => ({}),
  isComplete: ({ items }, answer) => items.every(({ id }) => answer[id] !== undefined),
  isCorrect: ({ items }, answer) => items.every(({ id, group }) => answer[id] === group),
  retryHelp: () => ({ kind: 'look-again' }),
};
