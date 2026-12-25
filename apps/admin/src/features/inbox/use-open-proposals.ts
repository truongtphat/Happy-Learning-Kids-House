import { useCallback } from 'react';

import { useLoadable } from '../../shared/api/use-loadable';
import { useSession } from '../session/session';
import { listProposals } from './inbox-api';

/** How many proposals wait for the admin. Zero for others, who cannot decide, and while loading. */
export function useOpenProposals(): number {
  const session = useSession();
  const isAdmin = session.status === 'signedIn' && session.role === 'admin';
  const [state] = useLoadable(
    useCallback(
      async () => (isAdmin ? listProposals('open') : { ok: true as const, data: [] }),
      [isAdmin],
    ),
  );
  return state.status === 'ready' ? state.data.length : 0;
}
