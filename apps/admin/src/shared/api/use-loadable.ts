import { useCallback, useEffect, useState } from 'react';

type LoadResult<T> = { ok: true; data: T } | { ok: false; errorKey: string };

export type Loadable<T> =
  { status: 'loading' } | { status: 'ready'; data: T } | { status: 'failed'; errorKey: string };

// Returns the loaded value and a reload function; `load` must be stable (useCallback) for its inputs.
export function useLoadable<T>(load: () => Promise<LoadResult<T>>): [Loadable<T>, () => void] {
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

