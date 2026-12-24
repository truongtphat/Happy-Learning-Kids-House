import type { Activity, ActivityType } from '@dreamylearn/lesson-schema';
import { authoringOf } from '@dreamylearn/lesson-schema/authoring';

export function createActivity(type: ActivityType, id: string): Activity {
  return authoringOf(type).create(id);
}
