import type { Activity, ActivityType } from '@dreamylearn/lesson-schema';
import type { ComponentType } from 'react';

import { CountObjectsForm } from './forms/choice/CountObjectsForm';
import { ListenAndPickForm } from './forms/choice/ListenAndPickForm';
import { TapChoiceForm } from './forms/choice/TapChoiceForm';

// Template forms (M4-15, M4-16) register here; until then every type falls back to the JSON view.
export interface ActivityFormProps {
  activity: Activity;
  readOnly: boolean;
  onChange: (patch: Partial<Activity>) => void;
}

// Each form receives only its own activity type; the registry dispatches by type, so the narrowing cast is safe.
export const activityForms: Partial<Record<ActivityType, ComponentType<ActivityFormProps>>> = {
  'tap-choice': TapChoiceForm as ComponentType<ActivityFormProps>,
  'listen-and-pick': ListenAndPickForm as ComponentType<ActivityFormProps>,
  'count-objects': CountObjectsForm as ComponentType<ActivityFormProps>,
};
