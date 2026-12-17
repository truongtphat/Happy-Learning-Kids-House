export { mergeCompletion } from './merge';
export {
  getAllLessonProgress,
  getPendingEvents,
  markEventsSynced,
  recordCompletion,
  recordEvent,
} from './progress-store';
export type {
  LessonCompletion,
  LessonProgress,
  NewProgressEvent,
  ProgressEvent,
  ProgressEventType,
} from './progress-types';
export { LOCAL_CHILD_ID } from './progress-types';
export { useLessonProgress } from './use-lesson-progress';
