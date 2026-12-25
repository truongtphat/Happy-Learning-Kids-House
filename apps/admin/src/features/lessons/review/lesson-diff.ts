import { leavesOf } from './content-leaves';

type ReviewActivity = { id: string; [field: string]: unknown };
type ReviewLesson = { activities?: ReviewActivity[]; [field: string]: unknown };

export type Change = { path: string; before?: string; after?: string };
export type ActivityChange = {
  id: string;
  /** Its number now, or before when it was removed. */
  number: number;
  kind: 'added' | 'removed' | 'changed' | 'moved';
  changes: Change[];
};
export type LessonChanges = { lesson: Change[]; activities: ActivityChange[] };

function changesBetween(before: unknown, after: unknown): Change[] {
  const old = new Map(leavesOf(before).map(({ path, value }) => [path, value]));
  const now = new Map(leavesOf(after).map(({ path, value }) => [path, value]));
  const paths = new Set([...now.keys(), ...old.keys()]);
  return [...paths]
    .filter((path) => old.get(path) !== now.get(path))
    .map((path) => ({ path, before: old.get(path), after: now.get(path) }));
}

const listOf = (lesson: ReviewLesson) => lesson.activities ?? [];
const withoutActivities = (lesson: ReviewLesson) => ({ ...lesson, activities: undefined });

/** What is different for a child. Activities are the same one when they have the same id. */
export function lessonChanges(before: ReviewLesson, after: ReviewLesson): LessonChanges {
  const old = listOf(before);
  const now = listOf(after);
  const keptBefore = old.filter(({ id }) => now.some((activity) => activity.id === id));
  const keptNow = now.filter(({ id }) => old.some((activity) => activity.id === id));

  const present = now.flatMap((activity, index): ActivityChange[] => {
    const { id } = activity;
    const number = index + 1;
    const earlier = old.find((candidate) => candidate.id === id);
    if (!earlier) return [{ id, number, kind: 'added', changes: [] }];
    const changes = changesBetween(earlier, activity);
    if (changes.length > 0) return [{ id, number, kind: 'changed', changes }];
    const place = keptNow.indexOf(activity);
    return keptBefore[place]?.id === id ? [] : [{ id, number, kind: 'moved', changes: [] }];
  });
  const removed = old.flatMap((activity, index): ActivityChange[] =>
    now.some(({ id }) => id === activity.id)
      ? []
      : [{ id: activity.id, number: index + 1, kind: 'removed', changes: [] }],
  );

  return {
    lesson: changesBetween(withoutActivities(before), withoutActivities(after)),
    activities: [...present, ...removed],
  };
}
