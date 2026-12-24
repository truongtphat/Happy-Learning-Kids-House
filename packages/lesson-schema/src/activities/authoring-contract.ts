import type { LocalizedText } from '@dreamylearn/language';

import type { Item, ItemLabel } from '../item';
import type { Choice } from './choice';
import { PLACEHOLDER } from './placeholder';
import type { AcceptedAnswers } from './short-answer/schema';

/** Which part of a question a text belongs to; the Studio has a label for each. */
export type TextName =
  | 'choice'
  | 'target-caption'
  | 'counted-object'
  | 'pair-item'
  | 'pair-target'
  | 'sequence-item'
  | 'group'
  | 'group-item'
  | 'blank-text'
  | 'blank-answer'
  | 'extra-tile'
  | 'accepted-answers'
  | 'sample-answer';

export type TextField = {
  /** Its place in the activity, for example `choices.0.label`. */
  field: string;
  name: TextName;
  /** Counted from 1, for texts in a list. */
  number?: number;
  /** Several texts for each language where more than one answer is right. */
  value: ItemLabel | AcceptedAnswers | undefined;
};

export type SpokenField = { slot: string; field: string };

export type ItemMapper = <T extends Item>(item: T) => T;

/** What the Studio and the content tools need to know about a question format. */
export type ActivityAuthoring<TActivity extends { type: string }> = {
  type: TActivity['type'];
  /** A new activity that is valid, with `PLACEHOLDER` wherever the author has to write. */
  create: (id: string) => TActivity;
  /** The texts to translate, besides prompt, hint and feedback, which every format has. */
  texts: (activity: TActivity) => TextField[];
  /** Everything that can have a picture. */
  items: (activity: TActivity) => Item[];
  mapItems: (activity: TActivity, map: ItemMapper) => TActivity;
  /** The texts a voice reads out. */
  spoken: readonly SpokenField[];
  /** A complete example, for tests and previews. */
  sample: TActivity;
};

export const SPOKEN_PROMPT: SpokenField = { slot: 'prompt', field: 'prompt' };

export { PLACEHOLDER };

// English only: the check list then reports the other language as missing.
export function placeholder(): LocalizedText {
  return { en: PLACEHOLDER };
}

export function newQuestion(id: string) {
  return {
    id,
    prompt: placeholder(),
    feedback: { correct: placeholder(), retry: placeholder() },
  };
}

export function newChoices(): Choice[] {
  return [
    { id: 'c1', label: placeholder(), correct: true },
    { id: 'c2', label: placeholder(), correct: false },
  ];
}

export function labelsOf(items: { label: ItemLabel }[], list: string, name: TextName): TextField[] {
  return items.map((item, index) => ({
    field: `${list}.${index}.label`,
    name,
    number: index + 1,
    value: item.label,
  }));
}

export const SAMPLE_FEEDBACK = {
  correct: { en: 'Great job!', vi: 'Giỏi lắm!' },
  retry: { en: 'Try again', vi: 'Thử lại nhé' },
};
