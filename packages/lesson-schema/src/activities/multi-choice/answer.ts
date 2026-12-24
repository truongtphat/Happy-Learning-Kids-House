import type { AnswerRules } from '../contract';
import type { MultiChoiceActivity } from './schema';

/** The ids of the chosen tiles, in any order. */
export type MultiChoiceAnswer = string[];

function countMistakes({ choices }: MultiChoiceActivity, answer: MultiChoiceAnswer) {
  const isChosen = (id: string) => answer.includes(id);
  return {
    missing: choices.filter(({ id, correct }) => correct === true && !isChosen(id)).length,
    wrong: choices.filter(({ id, correct }) => correct !== true && isChosen(id)).length,
  };
}

export const multiChoiceAnswer: AnswerRules<MultiChoiceActivity, MultiChoiceAnswer> = {
  emptyAnswer: () => [],
  isComplete: (_activity, answer) => answer.length > 0,
  isCorrect: (activity, answer) => {
    const { missing, wrong } = countMistakes(activity, answer);
    return missing === 0 && wrong === 0;
  },
  retryHelp: (activity, answer) => {
    const { missing, wrong } = countMistakes(activity, answer);
    if (wrong > 0) return { kind: 'look-again' };
    return missing > 0 ? { kind: 'missing', count: missing } : undefined;
  },
};
