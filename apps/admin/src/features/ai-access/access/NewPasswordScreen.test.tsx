import '../../../shared/i18n/i18n';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setNewPassword } from '../ai-access-api';
import { NewPasswordScreen } from './NewPasswordScreen';
import { failed, ok, renderAt } from './testing';

vi.mock('../ai-access-api');

const save = async () => {
  await userEvent.type(screen.getByLabelText(/^Password/), 'a-new-long-word');
  await userEvent.click(screen.getByRole('button', { name: 'Save password' }));
};

describe('NewPasswordScreen', () => {
  beforeEach(() => vi.resetAllMocks());

  it('sends the code from behind the # and leads to the sign-in', async () => {
    vi.mocked(setNewPassword).mockResolvedValue(ok(undefined));
    renderAt('/new-password#code-1', <NewPasswordScreen />);
    await save();

    expect(setNewPassword).toHaveBeenCalledWith('code-1', 'a-new-long-word');
    expect(await screen.findByRole('link', { name: 'To the sign-in page' })).toBeInTheDocument();
  });

  it('says when the link has ended, or has no code', async () => {
    vi.mocked(setNewPassword).mockResolvedValue(failed('aiAccess.newPassword.linkEnded'));
    const { unmount } = renderAt('/new-password#old', <NewPasswordScreen />);
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('This link does not work');
    unmount();

    renderAt('/new-password', <NewPasswordScreen />);
    expect(screen.getByRole('button', { name: 'Save password' })).toBeDisabled();
  });
});
