import '../../../shared/i18n/i18n';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadRequestInfo, requestAccess } from '../ai-access-api';
import { RequestAccessScreen } from './RequestAccessScreen';
import { failed, ok, renderAt } from './testing';

vi.mock('../ai-access-api');

const send = () => userEvent.click(screen.getByRole('button', { name: 'Send request' }));

async function fillIn() {
  await userEvent.type(await screen.findByLabelText('Your name'), 'Minh Anh');
  await userEvent.type(screen.getByLabelText('Email'), 'minh@example.com');
  await userEvent.type(screen.getByLabelText(/^Password/), 'long-enough-word');
  await userEvent.type(screen.getByLabelText('What would you like to make?'), 'Scenes');
  await userEvent.click(screen.getByLabelText('Scenes'));
}

describe('RequestAccessScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(loadRequestInfo).mockResolvedValue(ok({ isOpen: true, termsVersion: 'v1' }));
  });

  it('needs the terms, then sends what was typed and thanks', async () => {
    vi.mocked(requestAccess).mockResolvedValue(ok(undefined));
    renderAt('/request-access', <RequestAccessScreen />);
    await fillIn();
    await send();
    expect(screen.getByRole('alert')).toHaveTextContent('Please accept the contributor terms.');
    expect(requestAccess).not.toHaveBeenCalled();

    await userEvent.click(screen.getByLabelText('I accept the contributor terms.'));
    await send();

    expect(requestAccess).toHaveBeenCalledWith({
      name: 'Minh Anh',
      email: 'minh@example.com',
      password: 'long-enough-word',
      reason: 'Scenes',
      areas: ['scenes'],
      termsVersion: 'v1',
    });
    expect(
      await screen.findByText(/Sign in with this email to see the answer/),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Your name')).not.toBeInTheDocument();
  });

  it('keeps the text when the server finds a problem', async () => {
    vi.mocked(requestAccess).mockResolvedValue(failed('aiAccess.errors.password'));
    renderAt('/request-access', <RequestAccessScreen />);
    await fillIn();
    await userEvent.click(screen.getByLabelText('I accept the contributor terms.'));
    await send();

    expect(await screen.findByRole('alert')).toHaveTextContent('at least 10 characters');
    expect(screen.getByLabelText('Your name')).toHaveValue('Minh Anh');
  });

  it('shows no form while requests are off', async () => {
    vi.mocked(loadRequestInfo).mockResolvedValue(ok({ isOpen: false, termsVersion: 'v1' }));
    renderAt('/request-access', <RequestAccessScreen />);

    expect(await screen.findByText('We are not taking requests now.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send request' })).not.toBeInTheDocument();
  });
});
