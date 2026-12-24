import { type Language, localize } from '@dreamylearn/language';

import type { AnswerRules } from '../contract';
import type { Blank, BlankInput, FillBlankActivity } from './schema';

/** Blank id → the word, letter or number in it. */
export type FillBlankAnswer = Record<string, string>;

/** Compared by text, so two equal tiles may swap places. */
export function isBlankRight(
  input: BlankInput,
  blank: Blank,
  given: string | undefined,
  language: Language,
): boolean {
  if (!given) return false;
  const right = localize(blank.answer, language);
  if (input === 'number') return Number(given) === Number(right);
  return given.normalize('NFC') === right.normalize('NFC');
}

export const fillBlankAnswer: AnswerRules<FillBlankActivity, FillBlankAnswer> = {
  emptyAnswer: () => ({}),
  isComplete: ({ blanks }, answer) => blanks.every(({ id }) => Boolean(answer[id])),
  isCorrect: ({ input, blanks }, answer, language) =>
    blanks.every((blank) => isBlankRight(input, blank, answer[blank.id], language)),
  retryHelp: () => ({ kind: 'look-again' }),
};
