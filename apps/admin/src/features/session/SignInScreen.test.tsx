import '../../shared/i18n/i18n';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadRequestInfo } from '../ai-access/ai-access-api';
import { confirmSetup, enterSecondStep, startSetup } from './second-step';
import { loadRole, login } from './session';
import { SignInScreen } from './SignInScreen';

vi.mock('./session', () => ({
  login: vi.fn(),
  loadRole: vi.fn(),
  TICKET_ENDED: 'errors.ticket_not_valid',
}));
vi.mock('../ai-access/ai-access-api', () => ({ loadRequestInfo: vi.fn() }));
vi.mock('./second-step', () => ({
  enterSecondStep: vi.fn(),
  startSetup: vi.fn(),
  confirmSetup: vi.fn(),
}));

const SETUP = {
  secret: 'AAAABBBBCCCCDDDD',
  address: 'otpauth://totp/DreamyLearn:a?secret=AAAABBBBCCCCDDDD',
};

function renderScreen() {
  return render(
    <MemoryRouter initialEntries={['/sign-in']}>
      <Routes>
        <Route path="/sign-in" element={<SignInScreen />} />
        <Route path="/" element={<p>Inside</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const signIn = () => userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

describe('SignInScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(loadRequestInfo).mockResolvedValue({
      ok: true,
      data: { isOpen: false, termsVersion: 'v1' },
    });
  });

  it('leads to the request for access only while requests are open', async () => {
    const { unmount } = renderScreen();
    await waitFor(() => expect(loadRequestInfo).toHaveBeenCalled());
    expect(screen.queryByRole('link', { name: 'Request access' })).not.toBeInTheDocument();
    unmount();

    vi.mocked(loadRequestInfo).mockResolvedValue({
      ok: true,
      data: { isOpen: true, termsVersion: 'v1' },
    });
    renderScreen();
    expect(await screen.findByRole('link', { name: 'Request access' })).toHaveAttribute(
      'href',
      '/request-access',
    );
  });

  it('submitsEmailAndPassword', async () => {
    vi.mocked(login).mockResolvedValue({ ok: true });
    renderScreen();

    await userEvent.type(screen.getByLabelText('Email'), 'staff@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'a-long-password');
    await signIn();

    expect(login).toHaveBeenCalledWith('staff@example.com', 'a-long-password');
    expect(await screen.findByText('Inside')).toBeInTheDocument();
  });

  it('showsTheMappedError', async () => {
    vi.mocked(login).mockResolvedValue({ ok: false, errorKey: 'errors.invalid_credentials' });
    renderScreen();

    await signIn();

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is not right.');
  });

  it('disablesTheButtonWhileSending', async () => {
    let finish: (value: { ok: false; errorKey: string }) => void = () => undefined;
    vi.mocked(login).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderScreen();

    await signIn();

    expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
    finish({ ok: false, errorKey: 'errors.offline' });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled());
  });

  it('asks for the code after the password and says when it is wrong', async () => {
    vi.mocked(login).mockResolvedValue({ ok: true, next: { step: 'code', ticket: 'ticket-1' } });
    vi.mocked(enterSecondStep)
      .mockResolvedValueOnce({ ok: false, errorKey: 'errors.wrong_code' })
      .mockResolvedValueOnce({ ok: true });
    renderScreen();
    await signIn();

    const field = await screen.findByLabelText('Enter the 6 digits from your app');
    expect(field).toHaveFocus();
    await userEvent.type(field, '123 456');
    await userEvent.click(screen.getByLabelText('Remember this computer for 30 days'));
    await signIn();
    expect(await screen.findByRole('alert')).toHaveTextContent('This code is not right');
    expect(screen.queryByText('Inside')).not.toBeInTheDocument();
    await signIn();

    expect(enterSecondStep).toHaveBeenLastCalledWith('ticket-1', '123456', true);
    expect(await screen.findByText('Inside')).toBeInTheDocument();
  });

  it('takes a recovery code, and goes back to the password when the time is over', async () => {
    vi.mocked(login).mockResolvedValue({ ok: true, next: { step: 'code', ticket: 'ticket-1' } });
    vi.mocked(enterSecondStep).mockResolvedValue({
      ok: false,
      errorKey: 'errors.ticket_not_valid',
    });
    renderScreen();
    await signIn();

    await userEvent.click(await screen.findByRole('button', { name: 'Use a recovery code' }));
    await userEvent.type(screen.getByLabelText('Recovery code'), 'ABCD-EFGH-JKMN-PQRS');
    await signIn();

    expect(enterSecondStep).toHaveBeenCalledWith('ticket-1', 'ABCD-EFGH-JKMN-PQRS', false);
    expect(await screen.findByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('That took too long.');
  });

  it('sets the second step up and shows the recovery codes before going on', async () => {
    vi.mocked(login).mockResolvedValue({ ok: true, next: { step: 'setup', ticket: 'ticket-2' } });
    vi.mocked(startSetup).mockResolvedValue({ ok: true, data: SETUP });
    vi.mocked(confirmSetup).mockResolvedValue({ ok: true, data: ['AAAA-BBBB-CCCC-DDDD'] });
    vi.mocked(loadRole).mockResolvedValue({ ok: true });
    renderScreen();
    await signIn();

    expect(
      await screen.findByRole('img', { name: 'Code picture for the authenticator app' }),
    ).toBeInTheDocument();
    expect(screen.getByText('AAAA BBBB CCCC DDDD')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Enter the 6 digits from your app'), '654321');
    await userEvent.click(screen.getByRole('button', { name: 'Turn on' }));

    expect(confirmSetup).toHaveBeenCalledWith('654321', 'ticket-2');
    expect(await screen.findByText('AAAA-BBBB-CCCC-DDDD')).toBeInTheDocument();
    expect(screen.queryByText('Inside')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'I saved them' }));
    expect(await screen.findByText('Inside')).toBeInTheDocument();
  });
});
