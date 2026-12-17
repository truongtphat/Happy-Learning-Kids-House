import '../../shared/i18n/i18n';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { login } from './session';
import { SignInScreen } from './SignInScreen';

vi.mock('./session', () => ({ login: vi.fn() }));

function renderScreen() {
  return render(
    <MemoryRouter>
      <SignInScreen />
    </MemoryRouter>,
  );
}

describe('SignInScreen', () => {
  beforeEach(() => {
    vi.mocked(login).mockReset();
  });

  it('submitsEmailAndPassword', async () => {
    vi.mocked(login).mockResolvedValue({ ok: true });
    renderScreen();

    await userEvent.type(screen.getByLabelText('Email'), 'staff@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'a-long-password');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(login).toHaveBeenCalledWith('staff@example.com', 'a-long-password');
  });

  it('showsTheMappedError', async () => {
    vi.mocked(login).mockResolvedValue({ ok: false, errorKey: 'errors.invalid_credentials' });
    renderScreen();

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is not right.');
  });

  it('disablesTheButtonWhileSending', async () => {
    let finish: (value: { ok: true }) => void = () => undefined;
    vi.mocked(login).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderScreen();

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
    finish({ ok: true });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled());
  });
});
