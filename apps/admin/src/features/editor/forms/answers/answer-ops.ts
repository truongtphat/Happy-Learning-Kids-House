import { type Language, LANGUAGES } from '@dreamylearn/language';
import {
  type AcceptedAnswers,
  MAX_ACCEPTED,
  type ShortAnswerActivity,
} from '@dreamylearn/lesson-schema';
import { PLACEHOLDER } from '@dreamylearn/lesson-schema/authoring';

type Patch = Partial<ShortAnswerActivity>;

/** A language without answers is left out: the schema refuses an empty list. */
function withAnswers(
  accepted: AcceptedAnswers,
  language: Language,
  answers: string[],
): AcceptedAnswers {
  const next: AcceptedAnswers = { en: accepted.en };
  for (const each of LANGUAGES) {
    const list = each === language ? answers : accepted[each];
    if (list && list.length > 0) next[each] = list;
  }
  return next;
}

export function answersIn(accepted: AcceptedAnswers, language: Language): string[] {
  return accepted[language] ?? [];
}

export function canAddAnswer(accepted: AcceptedAnswers, language: Language): boolean {
  return answersIn(accepted, language).length < MAX_ACCEPTED;
}

export function addAnswer(accepted: AcceptedAnswers, language: Language): AcceptedAnswers {
  if (!canAddAnswer(accepted, language)) return accepted;
  return withAnswers(accepted, language, [...answersIn(accepted, language), PLACEHOLDER]);
}

export function changeAnswer(
  accepted: AcceptedAnswers,
  language: Language,
  index: number,
  text: string,
): AcceptedAnswers {
  const answers = answersIn(accepted, language).map((each, at) => (at === index ? text : each));
  return withAnswers(accepted, language, answers);
}

export function removeAnswer(
  accepted: AcceptedAnswers,
  language: Language,
  index: number,
): AcceptedAnswers {
  const answers = answersIn(accepted, language);
  if (answers.length <= 1) return accepted;
  return withAnswers(
    accepted,
    language,
    answers.filter((_, at) => at !== index),
  );
}

export function changeKind(isOwnWords: boolean): Patch {
  return isOwnWords
    ? { accepted: undefined, sample: { en: PLACEHOLDER } }
    : { accepted: { en: [PLACEHOLDER] }, sample: undefined };
}
