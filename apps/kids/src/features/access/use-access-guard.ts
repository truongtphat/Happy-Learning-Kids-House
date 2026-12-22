import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import type { AccessState } from './access-state';
import { getAccessState } from './access-store';

/**
 * Sends a child whose pass has ended to the waiting screen, and a visitor without an account to the
 * demo lessons. Checked only when a screen opens, so a started lesson can always be finished.
 */
export function useAccessGuard({ allowDemo = false } = {}): AccessState | undefined {
  const navigate = useNavigate();
  const [state, setState] = useState<AccessState>();

  useEffect(() => {
    let mounted = true;
    void getAccessState().then((current) => {
      if (!mounted) return;
      if (current === 'closed') navigate('/waiting', { replace: true });
      else if (current === 'demo' && !allowDemo) navigate('/try', { replace: true });
      else setState(current);
    });
    return () => {
      mounted = false;
    };
  }, [navigate, allowDemo]);

  return state;
}
