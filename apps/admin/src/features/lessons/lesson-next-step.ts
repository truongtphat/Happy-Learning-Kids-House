import { availableActions, canEditContent } from './lesson-actions';
import { isStatus, type LessonListItem } from './lessons-api';

export type Viewer = { role: string; staffId: string };
export type NextStep = 'continue' | 'review' | 'open';

/** What the signed-in person would do with this lesson next. The server still decides. */
export function nextStep(lesson: LessonListItem, { role, staffId }: Viewer): NextStep {
  const status = lesson.latestStatus;
  if (!status || !isStatus(status)) return 'open';
  const isAuthor = lesson.latestAuthorId === staffId;
  if (canEditContent(role, status, isAuthor)) return 'continue';
  const canPublish = availableActions(role, status, isAuthor).includes('publish');
  return canPublish && !isAuthor ? 'review' : 'open';
}

export function latestVersionPath(lesson: LessonListItem): string {
  const lessonPath = `/lessons/${lesson.id}`;
  return lesson.latestVersion ? `${lessonPath}/versions/${lesson.latestVersion}` : lessonPath;
}
