import { useCallback, useEffect, useState } from 'react';

import {
  type ApiResult,
  getCurrentStaffId,
  getLesson,
  getVersion,
  type LessonListItem,
  listLessons,
  listLevels,
} from './lessons-api';

export type Loadable<T> =
  { status: 'loading' } | { status: 'ready'; data: T } | { status: 'failed'; errorKey: string };

export type LessonsForStaff = { lessons: LessonListItem[]; hasMore: boolean; staffId: string };

// Returns the loaded value and a reload function; `load` must be stable (useCallback) for its inputs.
function useLoadable<T>(load: () => Promise<ApiResult<T>>): [Loadable<T>, () => void] {
  const [state, setState] = useState<Loadable<T>>({ status: 'loading' });
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    void load().then((result) => {
      if (!active) return;
      setState(
        result.ok
          ? { status: 'ready', data: result.data }
          : { status: 'failed', errorKey: result.errorKey },
      );
    });
    return () => {
      active = false;
    };
  }, [load, revision]);

  const reload = useCallback(() => setRevision((value) => value + 1), []);
  return [state, reload];
}

async function loadLessonsAndStaffId(): Promise<ApiResult<LessonsForStaff>> {
  const [lessons, staffId] = await Promise.all([listLessons(), getCurrentStaffId()]);
  if (!lessons.ok) return lessons;
  if (!staffId.ok) return staffId;
  return { ok: true, data: { ...lessons.data, staffId: staffId.data } };
}

export function useLessonsForStaff() {
  return useLoadable(loadLessonsAndStaffId);
}

export function useLevels() {
  return useLoadable(listLevels);
}

export function useLesson(lessonId: string) {
  return useLoadable(useCallback(() => getLesson(lessonId), [lessonId]));
}

export function useVersion(lessonId: string, version: number) {
  return useLoadable(useCallback(() => getVersion(lessonId, version), [lessonId, version]));
}

export function useCurrentStaffId() {
  return useLoadable(getCurrentStaffId);
}
