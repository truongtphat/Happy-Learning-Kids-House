import { ACTIVITY_TYPES } from '../src/activities';
import { ACTIVITY_AUTHORING } from '../src/authoring';

/** Lies in `api/`, because the API is built from that folder alone. */
export const ACTIVITY_TYPES_FILE = new URL(
  '../../../api/src/DreamyLearn.Api/Features/Lessons/activity-types.json',
  import.meta.url,
);

export function activityTypesJson(): string {
  const types = ACTIVITY_TYPES.map((type) => ({ type, spoken: ACTIVITY_AUTHORING[type].spoken }));
  return `${JSON.stringify(types, null, 2)}\n`;
}
