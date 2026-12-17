import { useCallback, useEffect, useState } from 'react';

import {
  type ApiResult,
  getCurrentStaffId,
  getLesson,
  getVersion,
  listLessons,
} from './lessons-api';

export type Loadable<T> =
  { status: 'loading' } | { status: 'ready'; data: T } | { status: 'failed'; errorKey: string };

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

export function useLessons() {
  return useLoadable(listLessons);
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
