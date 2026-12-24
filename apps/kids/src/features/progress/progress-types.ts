export const LOCAL_CHILD_ID = 'local-child'; // one local profile until parent accounts exist (M3)

export type ProgressEventType = 'started' | 'answered' | 'completed';

export type ProgressEvent = {
  id: string; // client-generated UUID, so syncing twice is safe
  childId: string;
  lessonId: string;
  lessonVersion: number;
  activityId?: string;
  type: ProgressEventType;
  payload: Record<string, unknown>;
  occurredAt: string; // ISO time
  syncedAt?: string;
};

export type NewProgressEvent = Omit<ProgressEvent, 'id' | 'occurredAt' | 'childId' | 'syncedAt'>;

export type LessonProgress = {
  childId: string;
  lessonId: string;
  bestStars: number;
  completedAt?: string;
  attempts: number;
};

export type LessonCompletion = {
  lessonId: string;
  lessonVersion: number;
  stars: number;
  /** Active time since the last answer. */
  seconds?: number;
};

export type SettingEntry = { key: string; value: string };
