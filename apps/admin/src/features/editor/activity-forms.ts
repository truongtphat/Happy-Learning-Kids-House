import type { Activity, ActivityType } from '@dreamylearn/lesson-schema';
import type { ComponentType } from 'react';

import { ShortAnswerForm } from './forms/answers/ShortAnswerForm';
import { FillBlankForm } from './forms/blanks/FillBlankForm';
import { CountObjectsForm } from './forms/choice/CountObjectsForm';
import { ListenAndPickForm } from './forms/choice/ListenAndPickForm';
import { MultiChoiceForm } from './forms/choice/MultiChoiceForm';
import { TapChoiceForm } from './forms/choice/TapChoiceForm';
import { SortGroupsForm } from './forms/groups/SortGroupsForm';
import { DragMatchForm } from './forms/pairs/DragMatchForm';
import { SequenceForm } from './forms/pairs/SequenceForm';

// Every activity type has a form; the JSON view stays available for advanced edits.
export interface ActivityFormProps {
  activity: Activity;
  readOnly: boolean;
  onChange: (patch: Partial<Activity>) => void;
}

// Each form receives only its own activity type; the registry dispatches by type, so the narrowing cast is safe.
export const activityForms: Record<ActivityType, ComponentType<ActivityFormProps>> = {
  'tap-choice': TapChoiceForm as ComponentType<ActivityFormProps>,
  'multi-choice': MultiChoiceForm as ComponentType<ActivityFormProps>,
  'sort-groups': SortGroupsForm as ComponentType<ActivityFormProps>,
  'fill-blank': FillBlankForm as ComponentType<ActivityFormProps>,
  'short-answer': ShortAnswerForm as ComponentType<ActivityFormProps>,
  'listen-and-pick': ListenAndPickForm as ComponentType<ActivityFormProps>,
  'count-objects': CountObjectsForm as ComponentType<ActivityFormProps>,
  'drag-match': DragMatchForm as ComponentType<ActivityFormProps>,
  sequence: SequenceForm as ComponentType<ActivityFormProps>,
};
