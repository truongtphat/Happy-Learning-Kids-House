import type { ActivityType } from '@dreamylearn/lesson-schema';

import type { RegisteredTemplate } from '../lesson-player/template';
import { countObjectsTemplate } from './count-objects';
import { dragMatchTemplate } from './drag-match';
import { fillBlankTemplate } from './fill-blank';
import { listenAndPickTemplate } from './listen-and-pick';
import { multiChoiceTemplate } from './multi-choice';
import { sequenceTemplate } from './sequence';
import { shortAnswerTemplate } from './short-answer';
import { sortGroupsTemplate } from './sort-groups';
import { tapChoiceTemplate } from './tap-choice';

export const ACTIVITY_TEMPLATES: Record<ActivityType, RegisteredTemplate> = {
  'listen-and-pick': listenAndPickTemplate,
  'tap-choice': tapChoiceTemplate,
  'drag-match': dragMatchTemplate,
  'count-objects': countObjectsTemplate,
  sequence: sequenceTemplate,
  'multi-choice': multiChoiceTemplate,
  'sort-groups': sortGroupsTemplate,
  'fill-blank': fillBlankTemplate,
  'short-answer': shortAnswerTemplate,
};

export function getTemplate(type: string): RegisteredTemplate | undefined {
  return (ACTIVITY_TEMPLATES as Record<string, RegisteredTemplate | undefined>)[type];
}
