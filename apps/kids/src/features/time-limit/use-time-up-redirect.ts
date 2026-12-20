import { useEffect } from 'react';
import { useNavigate } from 'react-router';

import { isTimeUpNow } from './time-up';

export function useTimeUpRedirect(): void {
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    void isTimeUpNow().then((up) => {
      if (up && mounted) navigate('/time-up', { replace: true });
    });
    return () => {
      mounted = false;
    };
  }, [navigate]);
}
