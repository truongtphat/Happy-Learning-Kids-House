// Mirrors Features/Lessons/LessonTransitions.cs and the content rules in LessonEndpoints.cs.
// The server decides; these rules only decide which buttons the screen shows.

export type LessonStatus = 'draft' | 'in_review' | 'published' | 'archived';

export type LessonAction = 'submitForReview' | 'requestChanges' | 'publish' | 'archive';

const ADMIN = 'admin';
const AUTHOR = 'author';
const REVIEWER = 'reviewer';

export function availableActions(
  role: string,
  status: LessonStatus,
  isAuthor: boolean,
): LessonAction[] {
  switch (status) {
    case 'draft':
      return role === ADMIN || (role === AUTHOR && isAuthor) ? ['submitForReview'] : [];
    case 'in_review': {
      const actions: LessonAction[] = [];
      if (role === ADMIN || role === REVIEWER) actions.push('requestChanges');
      if (role === ADMIN || (role === REVIEWER && !isAuthor)) actions.push('publish');
      return actions;
    }
    case 'published':
      return role === ADMIN ? ['archive'] : [];
    case 'archived':
      return [];
  }
}

export function canCreateDraft(role: string): boolean {
  return role === ADMIN || role === AUTHOR;
}

export function canEditContent(role: string, status: LessonStatus, isAuthor: boolean): boolean {
  return status === 'draft' && (role === ADMIN || (role === AUTHOR && isAuthor));
}
