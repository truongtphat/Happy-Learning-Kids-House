import type {
  Activity,
  ActivityType,
  CurriculumTag,
  LessonPack,
  LocalizedText,
} from '@dreamylearn/lesson-schema';

import { createActivity } from './activity-defaults';

// A draft may be incomplete while the author works, so every field is optional.
export type LessonDraft = Partial<LessonPack>;
export type Rewards = LessonPack['rewards'];
export type MoveDirection = 'up' | 'down';

export function setObjective(draft: LessonDraft, objective: LocalizedText): LessonDraft {
  return { ...draft, objective };
}

export function setMinutes(draft: LessonDraft, estimatedMinutes: number | undefined): LessonDraft {
  return { ...draft, estimatedMinutes };
}

export function setRewards(draft: LessonDraft, change: Partial<Rewards>): LessonDraft {
  return { ...draft, rewards: { stars: 1, xp: 0, ...draft.rewards, ...change } };
}

export function setCurriculumTags(draft: LessonDraft, curriculum: CurriculumTag[]): LessonDraft {
  return { ...draft, curriculum };
}

export function nextActivityId(activities: Activity[]): string {
  const taken = new Set(activities.map((activity) => activity.id));
  let number = 1;
  while (taken.has(`a${number}`)) number += 1;
  return `a${number}`;
}

export function addActivity(draft: LessonDraft, type: ActivityType): LessonDraft {
  const activities = draft.activities ?? [];
  const activity = createActivity(type, nextActivityId(activities));
  return { ...draft, activities: [...activities, activity] };
}

export function removeActivity(draft: LessonDraft, activityId: string): LessonDraft {
  const activities = (draft.activities ?? []).filter((activity) => activity.id !== activityId);
  return { ...draft, activities };
}

export function moveActivity(
  draft: LessonDraft,
  activityId: string,
  direction: MoveDirection,
): LessonDraft {
  const activities = [...(draft.activities ?? [])];
  const index = activities.findIndex((activity) => activity.id === activityId);
  const target = direction === 'up' ? index - 1 : index + 1;
  const moving = activities[index];
  if (moving === undefined || target < 0 || target >= activities.length) {
    return { ...draft, activities };
  }
  activities.splice(index, 1);
  activities.splice(target, 0, moving);
  return { ...draft, activities };
}

export function updateActivity(
  draft: LessonDraft,
  activityId: string,
  patch: Partial<Activity>,
): LessonDraft {
  const activities = (draft.activities ?? []).map((activity) =>
    activity.id === activityId ? ({ ...activity, ...patch } as Activity) : activity,
  );
  return { ...draft, activities };
}
