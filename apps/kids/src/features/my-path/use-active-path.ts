import { useEffect, useState } from 'react';

import { type ChildPath, getActivePath, PATH_CHANGED_EVENT } from './path-store';

export function useActivePath(): { path: ChildPath | undefined; ready: boolean } {
  const [state, setState] = useState<{ path: ChildPath | undefined; ready: boolean }>({
    path: undefined,
    ready: false,
  });

  useEffect(() => {
    let active = true;
    const load = () => {
      getActivePath()
        // Without storage there is no path, and the islands stay open.
        .catch(() => undefined)
        .then((path) => {
          if (active) setState({ path, ready: true });
        });
    };

    load();
    window.addEventListener(PATH_CHANGED_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener(PATH_CHANGED_EVENT, load);
    };
  }, []);

  return state;
}
