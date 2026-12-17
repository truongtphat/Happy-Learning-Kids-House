import { useCallback, useEffect, useState } from 'react';

import { loadCatalog } from './load-pack';

export type LoadState<T> =
  { status: 'loading' } | { status: 'ready'; value: T } | { status: 'error'; error: unknown };

type Settled<K, T> = { key: K | null; version: number; state: LoadState<T> };

const LOADING: LoadState<never> = { status: 'loading' };

/** `load` must be stable (a module function or useCallback); `key` null means "nothing to load yet". */
export function useLoad<K, T>(
  key: K | null,
  load: (key: K) => Promise<T>,
): LoadState<T> & { reload: () => void } {
  const [version, setVersion] = useState(0);
  const [settled, setSettled] = useState<Settled<K, T> | null>(null);

  useEffect(() => {
    if (key === null) return;
    let active = true;
    const settle = (state: LoadState<T>) => {
      if (active) setSettled({ key, version, state });
    };
    load(key).then(
      (value) => settle({ status: 'ready', value }),
      (error: unknown) => settle({ status: 'error', error }),
    );
    return () => {
      active = false;
    };
  }, [key, load, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  const isCurrent = settled !== null && settled.key === key && settled.version === version;
  const state: LoadState<T> = isCurrent ? settled.state : (LOADING as LoadState<T>);
  return { ...state, reload };
}

export function useCatalog() {
  return useLoad('catalog', loadCatalog);
}
