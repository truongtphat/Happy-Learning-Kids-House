import { useEffect, useState } from 'react';

import { type AccessPass, getPass } from './access-api';

export function useChildPass(childId: string) {
  const [pass, setPass] = useState<AccessPass>();
  const [errorKey, setErrorKey] = useState<string>();

  useEffect(() => {
    let mounted = true;
    void getPass(childId).then((result) => {
      if (!mounted) return;
      if (result.ok) setPass(result.data);
      else setErrorKey(result.errorKey);
    });
    return () => {
      mounted = false;
    };
  }, [childId]);

  return { pass, setPass, errorKey, setErrorKey };
}

/** The end of a pass that is open now. */
export function openPassEnd(pass: AccessPass | undefined): string | undefined {
  return pass?.active && pass.endsAt ? pass.endsAt : undefined;
}
