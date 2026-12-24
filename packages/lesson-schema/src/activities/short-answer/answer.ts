import type { Language } from '@dreamylearn/language';

import type { AnswerRules } from '../contract';
import { cleanAnswer, withoutMarks } from './clean-answer';
import type { ShortAnswerActivity } from './schema';

function acceptedIn({ accepted }: ShortAnswerActivity, language: Language): string[] {
  return accepted?.[language] ?? accepted?.en ?? [];
}

function isOwnWords({ accepted }: ShortAnswerActivity): boolean {
  return accepted === undefined;
}

export const shortAnswerAnswer: AnswerRules<ShortAnswerActivity, string> = {
  emptyAnswer: () => '',
  isComplete: (_, answer) => cleanAnswer(answer) !== '',
  isCorrect: (activity, answer, language) => {
    const given = cleanAnswer(answer);
    if (isOwnWords(activity)) return given !== '';
    return acceptedIn(activity, language).some((right) => cleanAnswer(right) === given);
  },
  retryHelp: (activity, answer, language) => {
    const given = withoutMarks(answer);
    const isAlmostRight = acceptedIn(activity, language).some(
      (right) => withoutMarks(right) === given,
    );
    return isAlmostRight ? { kind: 'marks' } : undefined;
  },
  isOwnWords,
};
