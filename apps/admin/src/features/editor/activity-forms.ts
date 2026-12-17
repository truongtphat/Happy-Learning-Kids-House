import type { Activity, ActivityType } from '@dreamylearn/lesson-schema';
import type { ComponentType } from 'react';

// Template forms (M4-15, M4-16) register here; until then every type falls back to the JSON view.
export interface ActivityFormProps {
  activity: Activity;
  readOnly: boolean;
  onChange: (patch: Partial<Activity>) => void;
}

export const activityForms: Partial<Record<ActivityType, ComponentType<ActivityFormProps>>> = {};
