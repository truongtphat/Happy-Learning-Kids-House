import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ParentArea } from './ParentArea';
import { signOut } from './sign-out';

vi.mock('./ParentGate', () => ({
  ParentGate: ({ onPass }: { onPass: () => void }) => <button onClick={onPass}>pass</button>,
}));
vi.mock('./ParentTabs', () => ({ ParentTabs: () => <p>tabs</p> }));
vi.mock('./session', () => ({ restore: vi.fn(), useSession: () => ({ status: 'signedIn' }) }));
vi.mock('./sign-out', () => ({ signOut: vi.fn() }));

const mockedSignOut = vi.mocked(signOut);

beforeEach(() => {
  mockedSignOut.mockReset();
});

async function openAndLogOut() {
  render(<ParentArea />, { wrapper: MemoryRouter });
  await userEvent.click(screen.getByRole('button', { name: 'pass' }));
  await userEvent.click(screen.getByRole('button', { name: /^log out$/i }));
}

describe('ParentArea log out', () => {
  it('warnsBeforeLosingUnsavedProgress', async () => {
    mockedSignOut
      .mockResolvedValueOnce({ unsavedProgress: true, drawings: 0 })
      .mockResolvedValueOnce('signedOut');
    await openAndLogOut();

    expect(await screen.findByRole('alert')).toHaveTextContent(/not saved/i);
    expect(mockedSignOut).toHaveBeenLastCalledWith({ discardUnsaved: false });

    await userEvent.click(screen.getByRole('button', { name: /log out anyway/i }));
    expect(mockedSignOut).toHaveBeenLastCalledWith({ discardUnsaved: true });
  });

  it('canStayLoggedIn', async () => {
    mockedSignOut.mockResolvedValueOnce({ unsavedProgress: true, drawings: 0 });
    await openAndLogOut();

    await userEvent.click(await screen.findByRole('button', { name: /stay logged in/i }));

    expect(screen.queryByRole('alert')).toBeNull();
    expect(mockedSignOut).toHaveBeenCalledOnce();
  });

  it('namesTheDrawingsAndTheProgressInOneQuestion', async () => {
    mockedSignOut
      .mockResolvedValueOnce({ unsavedProgress: true, drawings: 3 })
      .mockResolvedValueOnce('signedOut');
    await openAndLogOut();

    const question = await screen.findByRole('alert');
    expect(question).toHaveTextContent(/not saved to your account/i);
    expect(question).toHaveTextContent(/3 drawings on this device will be deleted/i);

    await userEvent.click(screen.getByRole('button', { name: 'Sign out and delete them' }));
    expect(mockedSignOut).toHaveBeenLastCalledWith({ discardUnsaved: true });
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
