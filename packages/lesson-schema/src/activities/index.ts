import type { z } from 'zod';

import { countObjectsFormat } from './count-objects';
import { dragMatchFormat } from './drag-match';
import { fillBlankFormat } from './fill-blank';
import { listenAndPickFormat } from './listen-and-pick';
import { multiChoiceFormat } from './multi-choice';
import { sequenceFormat } from './sequence';
import { shortAnswerFormat } from './short-answer';
import { sortGroupsFormat } from './sort-groups';
import { tapChoiceFormat } from './tap-choice';

/** The one list of question formats. Every other list is a `Record<ActivityType, …>`. */
export const ACTIVITY_FORMATS = [
  listenAndPickFormat,
  tapChoiceFormat,
  dragMatchFormat,
  countObjectsFormat,
  sequenceFormat,
  multiChoiceFormat,
  sortGroupsFormat,
  fillBlankFormat,
  shortAnswerFormat,
] as const;

export type Activity = z.infer<(typeof ACTIVITY_FORMATS)[number]['schema']>;
export type ActivityType = Activity['type'];
export type ActivityOf<T extends ActivityType> = Extract<Activity, { type: T }>;

export const ACTIVITY_TYPES: readonly ActivityType[] = ACTIVITY_FORMATS.map(
  ({ schema }) => schema.shape.type.value,
);
