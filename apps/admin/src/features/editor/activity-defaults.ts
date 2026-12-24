import type { Activity, ActivityType } from '@dreamylearn/lesson-schema';
import { authoringOf } from '@dreamylearn/lesson-schema/authoring';

export { ACTIVITY_TYPES } from '@dreamylearn/lesson-schema';

export const DEFAULT_ACTIVITY_TYPE: ActivityType = 'listen-and-pick';

export function createActivity(type: ActivityType, id: string): Activity {
  return authoringOf(type).create(id);
}
