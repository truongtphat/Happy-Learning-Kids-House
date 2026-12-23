import { getActiveChildId } from '../progress/active-child';
import { getSetting, setSetting } from '../progress/progress-store';

/** The lessons an adult chose for this child, in order. */
export type ChildPath = { title: string; lessonIds: string[] };

/** Fired on `window` when a sync brought another path, so open screens can show it. */
export const PATH_CHANGED_EVENT = 'dl:path-changed';

const pathKey = (childId: string) => `path:${childId}`;

export async function savePath(childId: string, path: ChildPath | null): Promise<void> {
  const value = JSON.stringify(path && { title: path.title, lessonIds: path.lessonIds });
  if (value === ((await getSetting(pathKey(childId))) ?? 'null')) return;
  await setSetting(pathKey(childId), value);
  window.dispatchEvent(new Event(PATH_CHANGED_EVENT));
}

/** The active child's path. A damaged entry counts as none; the next sync brings it again. */
export async function getActivePath(): Promise<ChildPath | undefined> {
  const raw = await getSetting(pathKey(await getActiveChildId()));
  try {
    const parsed: unknown = JSON.parse(raw ?? 'null');
    return isChildPath(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function isChildPath(value: unknown): value is ChildPath {
  if (typeof value !== 'object' || value === null) return false;
  const { title, lessonIds } = value as Partial<ChildPath>;
  return (
    typeof title === 'string' &&
    Array.isArray(lessonIds) &&
    lessonIds.every((lessonId) => typeof lessonId === 'string')
  );
}
