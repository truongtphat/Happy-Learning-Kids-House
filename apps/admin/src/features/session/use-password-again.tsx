import { type ReactNode, useState } from 'react';

import { PasswordAgainDialog } from './PasswordAgainDialog';
import type { StaffResult } from './staff-call';

const PASSWORD_NEEDED = 'errors.password_needed';

type Waiting = { finish: (confirmed: boolean) => void };

/**
 * For sensitive steps. `run` makes the call; when the server wants the password again it asks for it
 * and makes the call once more. Render `dialog` in the screen.
 */
export function usePasswordAgain(): {
  run: <T>(call: () => Promise<StaffResult<T>>) => Promise<StaffResult<T>>;
  dialog: ReactNode;
} {
  const [waiting, setWaiting] = useState<Waiting>();

  async function run<T>(call: () => Promise<StaffResult<T>>): Promise<StaffResult<T>> {
    const first = await call();
    if (first.ok || first.errorKey !== PASSWORD_NEEDED) return first;
    const confirmed = await new Promise<boolean>((finish) => setWaiting({ finish }));
    setWaiting(undefined);
    return confirmed ? call() : first;
  }

  return { run, dialog: waiting ? <PasswordAgainDialog onClose={waiting.finish} /> : null };
}
