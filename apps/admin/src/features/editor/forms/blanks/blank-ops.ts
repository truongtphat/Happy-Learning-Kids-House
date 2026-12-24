import { DEFAULT_LANGUAGE, type Language, LANGUAGES, localize } from '@dreamylearn/language';
import {
  type Blank,
  blankIdsIn,
  type BlankInput,
  type FillBlankActivity,
  type ItemLabel,
  MAX_BLANKS,
  MAX_TILES,
} from '@dreamylearn/lesson-schema';
import { PLACEHOLDER } from '@dreamylearn/lesson-schema/authoring';

type Patch = Partial<FillBlankActivity>;
export type Selection = { start: number; end: number };

const isLetter = (character: string | undefined) => /[\p{L}\p{M}\p{N}]/u.test(character ?? '');

export function textIn(label: ItemLabel, language: Language): string {
  return typeof label === 'string' ? label : (label[language] ?? '');
}

function withText(label: ItemLabel, language: Language, text: string): ItemLabel {
  return typeof label === 'string' ? text : { ...label, [language]: text };
}

/** The marked part without spaces around it; without a mark, the word at the cursor. */
function markedPart(text: string, { start, end }: Selection): Selection {
  let [from, to] = [start, end];
  if (from === to) {
    while (isLetter(text[from - 1])) from -= 1;
    while (isLetter(text[to])) to += 1;
    return { start: from, end: to };
  }
  while (from < to && text[from] === ' ') from += 1;
  while (to > from && text[to - 1] === ' ') to -= 1;
  return { start: from, end: to };
}

function nextBlankId(blanks: readonly Blank[]): string {
  let number = 1;
  while (blanks.some(({ id }) => id === `b${number}`)) number += 1;
  return `b${number}`;
}

export function canAddBlank({ input, text, blanks }: FillBlankActivity, language: Language) {
  const usedIds = blankIdsIn(textIn(text, language));
  return (
    blanks.some(({ id }) => !usedIds.includes(id)) ||
    (input !== 'number' && blanks.length < MAX_BLANKS)
  );
}

/**
 * Turns the marked word into a blank and keeps it as the answer. A blank this language does not
 * have yet comes first, so marking a word in each language gives one blank and not two.
 */
export function makeBlank(
  activity: FillBlankActivity,
  language: Language,
  selection: Selection,
): Patch | undefined {
  if (!canAddBlank(activity, language)) return undefined;
  const { text, blanks } = activity;
  const sentence = textIn(text, language);
  const { start, end } = markedPart(sentence, selection);
  const word = sentence.slice(start, end);
  const isInsideBlank = sentence.lastIndexOf('{', start) > sentence.lastIndexOf('}', start - 1);
  if (word === '' || /[{}]/.test(word) || isInsideBlank || word === PLACEHOLDER) return undefined;

  const usedIds = blankIdsIn(sentence);
  const waiting = blanks.find(({ id }) => !usedIds.includes(id));
  const blank = waiting ?? {
    id: nextBlankId(blanks),
    answer: typeof text === 'string' ? '' : { en: PLACEHOLDER },
  };
  const filled = { ...blank, answer: answerWith(blank.answer, text, language, word) };
  return {
    text: withText(
      text,
      language,
      `${sentence.slice(0, start)}{${blank.id}}${sentence.slice(end)}`,
    ),
    blanks: waiting
      ? blanks.map((each) => (each.id === blank.id ? filled : each))
      : [...blanks, filled],
  };
}

function answerWith(
  answer: ItemLabel,
  text: ItemLabel,
  language: Language,
  word: string,
): ItemLabel {
  if (typeof text === 'string') return word;
  const translated = typeof answer === 'string' ? { en: answer || PLACEHOLDER } : answer;
  return { ...translated, [language]: word };
}

/** The words go back into the sentence, so nothing is lost. */
export function removeBlank({ text, blanks }: FillBlankActivity, blankId: string): Patch {
  const blank = blanks.find(({ id }) => id === blankId);
  if (!blank || blanks.length <= 1) return {};
  return {
    text: putBack(text, blank),
    blanks: blanks.filter(({ id }) => id !== blankId),
  };
}

function putBack(text: ItemLabel, { id, answer }: Blank): ItemLabel {
  if (typeof text === 'string')
    return text.replaceAll(`{${id}}`, localize(answer, DEFAULT_LANGUAGE));
  const next = { ...text };
  for (const language of LANGUAGES) {
    const sentence = text[language];
    if (sentence !== undefined)
      next[language] = sentence.replaceAll(`{${id}}`, localize(answer, language));
  }
  return next;
}

/** The number pad has one blank and no tiles; tiles need at least one more to choose from. */
export function changeInput(activity: FillBlankActivity, input: BlankInput): Patch {
  if (input !== 'number') {
    const { extra = [], blanks } = activity;
    const isAlone = blanks.length + extra.length < 2;
    return { input, extra: isAlone ? [{ en: PLACEHOLDER }] : extra };
  }
  let next = activity;
  for (const { id } of activity.blanks.slice(1)) next = { ...next, ...removeBlank(next, id) };
  return { input, extra: undefined, text: next.text, blanks: next.blanks };
}

export function canAddTile({ blanks, extra = [] }: FillBlankActivity): boolean {
  return blanks.length + extra.length < MAX_TILES;
}

export function addTile({ extra = [] }: FillBlankActivity): Patch {
  return { extra: [...extra, { en: PLACEHOLDER }] };
}

export function removeTile({ extra = [] }: FillBlankActivity, index: number): Patch {
  return { extra: extra.filter((_, each) => each !== index) };
}
