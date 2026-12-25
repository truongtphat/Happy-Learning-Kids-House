import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { confirmPassword, loadSecondStep, startSetup } from './second-step';
import { SignInSafetyScreen } from './SignInSafetyScreen';

vi.mock('./second-step', () => ({
  loadSecondStep: vi.fn(),
  startSetup: vi.fn(),
  confirmSetup: vi.fn(),
  confirmPassword: vi.fn(),
}));

const OFF = { isAvailable: true, isRequired: false, isSetUp: false, recoveryCodesLeft: 0 };
const SETUP = { secret: 'AAAABBBB', address: 'otpauth://totp/DreamyLearn:a?secret=AAAABBBB' };
const PASSWORD_NEEDED = { ok: false, errorKey: 'errors.password_needed' } as const;

describe('SignInSafetyScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(loadSecondStep).mockResolvedValue({ ok: true, data: OFF });
  });

  it('asks for the password again and then goes on by itself', async () => {
    vi.mocked(startSetup)
      .mockResolvedValueOnce(PASSWORD_NEEDED)
      .mockResolvedValueOnce({ ok: true, data: SETUP });
    vi.mocked(confirmPassword)
      .mockResolvedValueOnce({ ok: false, errorKey: 'errors.wrong_password' })
      .mockResolvedValueOnce({ ok: true });
    render(<SignInSafetyScreen />);

    await userEvent.click(await screen.findByRole('button', { name: 'Set up' }));
    const dialog = await screen.findByRole('dialog', { name: 'Enter your password again' });
    await userEvent.type(screen.getByLabelText('Password'), 'a-long-password');
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The password is not right.');
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByText('AAAA BBBB')).toBeInTheDocument();
    expect(dialog).not.toBeInTheDocument();
    expect(startSetup).toHaveBeenCalledTimes(2);
  });

  it('does nothing when the password is not given', async () => {
    vi.mocked(startSetup).mockResolvedValue(PASSWORD_NEEDED);
    render(<SignInSafetyScreen />);

    await userEvent.click(await screen.findByRole('button', { name: 'Set up' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter your password again');
    expect(startSetup).toHaveBeenCalledTimes(1);
  });

  it('says how many recovery codes are left', async () => {
    vi.mocked(loadSecondStep).mockResolvedValue({
      ok: true,
      data: { ...OFF, isSetUp: true, recoveryCodesLeft: 1 },
    });
    render(<SignInSafetyScreen />);

    expect(await screen.findByRole('status')).toHaveTextContent('1 recovery code left.');
  });

  it('explains when the server has no key', async () => {
    vi.mocked(loadSecondStep).mockResolvedValue({ ok: true, data: { ...OFF, isAvailable: false } });
    render(<SignInSafetyScreen />);

    expect(await screen.findByText(/not available here/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Set up' })).not.toBeInTheDocument();
  });
});
