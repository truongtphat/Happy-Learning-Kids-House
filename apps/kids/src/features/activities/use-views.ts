import { useEffect, useState } from 'react';

import { hasViews, loadViews, type Questions } from './views';

/** Ready at once when the views came with the lesson; the Studio's preview has to wait here. */
export function useViews(questions: Questions): 'loading' | 'ready' | 'error' {
  const [loaded, setLoaded] = useState<{ questions: Questions; ok: boolean }>();

  useEffect(() => {
    if (hasViews(questions)) return;
    let active = true;
    const settle = (ok: boolean) => {
      if (active) setLoaded({ questions, ok });
    };
    loadViews(questions).then(
      () => settle(true),
      () => settle(false),
    );
    return () => {
      active = false;
    };
  }, [questions]);

  if (hasViews(questions)) return 'ready';
  return loaded?.questions === questions && !loaded.ok ? 'error' : 'loading';
}
