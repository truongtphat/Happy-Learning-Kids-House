import type { AnswerRules } from '../contract';
import type { DragMatchActivity } from './schema';

export type MatchAnswer = Record<string, string>; // item pair id → target pair id

export function isMatchComplete(pairIds: string[], answer: MatchAnswer): boolean {
  return pairIds.every((id) => answer[id] !== undefined);
}

export function isMatchCorrect(pairIds: string[], answer: MatchAnswer): boolean {
  return pairIds.every((id) => answer[id] === id);
}

const pairIds = ({ pairs }: DragMatchActivity) => pairs.map((pair) => pair.id);

export const matchAnswer: AnswerRules<DragMatchActivity, MatchAnswer> = {
  emptyAnswer: () => ({}),
  isComplete: (activity, answer) => isMatchComplete(pairIds(activity), answer),
  isCorrect: (activity, answer) => isMatchCorrect(pairIds(activity), answer),
};
