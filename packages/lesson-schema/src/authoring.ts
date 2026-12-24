import type { Activity, ActivityOf, ActivityType } from './activities';
import type { ActivityAuthoring } from './activities/authoring-contract';
import { countObjectsAuthoring } from './activities/count-objects/authoring';
import { dragMatchAuthoring } from './activities/drag-match/authoring';
import { fillBlankAuthoring } from './activities/fill-blank/authoring';
import { listenAndPickAuthoring } from './activities/listen-and-pick/authoring';
import { multiChoiceAuthoring } from './activities/multi-choice/authoring';
import { sequenceAuthoring } from './activities/sequence/authoring';
import { shortAnswerAuthoring } from './activities/short-answer/authoring';
import { sortGroupsAuthoring } from './activities/sort-groups/authoring';
import { tapChoiceAuthoring } from './activities/tap-choice/authoring';

export {
  type ActivityAuthoring,
  PLACEHOLDER,
  type SpokenField,
  type TextField,
  type TextName,
} from './activities/authoring-contract';

export const ACTIVITY_AUTHORING: { [T in ActivityType]: ActivityAuthoring<ActivityOf<T>> } = {
  'listen-and-pick': listenAndPickAuthoring,
  'tap-choice': tapChoiceAuthoring,
  'drag-match': dragMatchAuthoring,
  'count-objects': countObjectsAuthoring,
  sequence: sequenceAuthoring,
  'multi-choice': multiChoiceAuthoring,
  'sort-groups': sortGroupsAuthoring,
  'fill-blank': fillBlankAuthoring,
  'short-answer': shortAnswerAuthoring,
};

/** Only for activities of this type: the type of the result cannot say so. */
export function authoringOf(type: ActivityType): ActivityAuthoring<Activity> {
  return ACTIVITY_AUTHORING[type] as unknown as ActivityAuthoring<Activity>;
}
