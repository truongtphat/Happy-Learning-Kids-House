import '../../../shared/i18n/i18n';

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSyncExternalStore } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { login, logout, type SessionState, useSession } from '../../session/session';
import { answerConnectRequest, loadConnectRequest, loadMe } from '../ai-access-api';
import { ConnectScreen } from './ConnectScreen';
import { leaveStudio } from './leave-studio';
import { failed, ME, ok, renderAt } from './testing';

vi.mock('../ai-access-api', async (original) => ({
  ...(await original()),
  answerConnectRequest: vi.fn(),
  loadConnectRequest: vi.fn(),
  loadMe: vi.fn(),
}));
vi.mock('./leave-studio');
vi.mock('../../session/session', async (original) => ({
  ...(await original()),
  login: vi.fn(),
  logout: vi.fn(),
  restore: vi.fn(),
  useSession: vi.fn(),
}));

const ADDRESS = 'http://localhost:5080/connect/authorize?a=1';
const REQUEST = {
  tool: 'Claude Code',
  returnsTo: 'localhost:45597',
  isLocal: true,
  areas: ['scenes', 'ideas'],
};

// Like the real session: a change is told to the page.
let current: SessionState;
let tell: () => void = () => undefined;
const sessionIs = (state: SessionState) => {
  current = state;
  tell();
};
const useFakeSession = () =>
  useSyncExternalStore(
    (listener) => {
      tell = listener;
      return () => undefined;
    },
    () => current,
  );

describe('ConnectScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(useSession).mockImplementation(useFakeSession);
    sessionIs({ status: 'signedIn', role: 'contributor' });
    vi.mocked(loadConnectRequest).mockResolvedValue(ok(REQUEST));
    vi.mocked(loadMe).mockResolvedValue(ok(ME));
  });

  it('says which tool, account, rights and where the answer goes', async () => {
    renderAt('/connect?request=request-1', <ConnectScreen />);

    expect(
      await screen.findByText('Claude Code wants to use your DreamyLearn account'),
    ).toBeInTheDocument();
    expect(loadConnectRequest).toHaveBeenCalledWith('request-1');
    expect(screen.getByText('Account: lan@example.com')).toBeInTheDocument();
    expect(
      screen.getByText(/make drafts for Scenes, Ideas\. It cannot publish/),
    ).toBeInTheDocument();
    expect(screen.getByText('Allow only if you started this yourself.')).toBeInTheDocument();
    expect(screen.getByText(/a program on this computer \(localhost:45597\)/)).toBeInTheDocument();
    expect(answerConnectRequest).not.toHaveBeenCalled();
  });

  it.each([
    ['Allow', true],
    ["Don't allow", false],
  ])('%s sends the answer and goes to the address of the server', async (name, allow) => {
    vi.mocked(answerConnectRequest).mockResolvedValue(ok({ address: ADDRESS }));
    renderAt('/connect?request=request-1', <ConnectScreen />);
    await userEvent.click(await screen.findByRole('button', { name }));

    expect(answerConnectRequest).toHaveBeenCalledExactlyOnceWith('request-1', allow);
    await waitFor(() => expect(leaveStudio).toHaveBeenCalledExactlyOnceWith(ADDRESS));
  });

  it('gives both answers the same look, and presses neither', async () => {
    renderAt('/connect?request=request-1', <ConnectScreen />);
    const allow = await screen.findByRole('button', { name: 'Allow' });
    const refuse = screen.getByRole('button', { name: "Don't allow" });

    expect(allow.className).toBe(refuse.className);
    expect(allow).not.toHaveFocus();
  });

  it('keeps the request while the person signs in', async () => {
    sessionIs({ status: 'signedOut' });
    vi.mocked(login).mockImplementation(async () => {
      sessionIs({ status: 'signedIn', role: 'contributor' });
      return { ok: true };
    });
    renderAt('/connect?request=request-1', <ConnectScreen />);
    expect(screen.getByText(/Sign in first/)).toBeInTheDocument();
    expect(loadConnectRequest).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('Email'), 'lan@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText(/^Claude Code wants/)).toBeInTheDocument();
    expect(loadConnectRequest).toHaveBeenCalledExactlyOnceWith('request-1');
  });

  it('lets the wrong person sign out', async () => {
    renderAt('/connect?request=request-1', <ConnectScreen />);
    await userEvent.click(await screen.findByRole('button', { name: 'Not you? Sign out' }));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('cannot be allowed without access', async () => {
    vi.mocked(loadConnectRequest).mockResolvedValue(ok({ ...REQUEST, areas: [] }));
    renderAt('/connect?request=request-1', <ConnectScreen />);

    expect(await screen.findByText(/no AI access now/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Allow' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: "Don't allow" })).toBeInTheDocument();
  });

  it('tells a late person to start again, on opening and on answering', async () => {
    vi.mocked(answerConnectRequest).mockResolvedValue(failed('aiAccess.connect.ended'));
    const { unmount } = renderAt('/connect?request=request-1', <ConnectScreen />);
    await userEvent.click(await screen.findByRole('button', { name: 'Allow' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This request has ended.');
    expect(leaveStudio).not.toHaveBeenCalled();
    unmount();

    vi.mocked(loadConnectRequest).mockResolvedValue(failed('aiAccess.connect.ended'));
    renderAt('/connect?request=request-1', <ConnectScreen />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Start again in your AI tool.');
  });

  it.each([
    ['/connect?problem=not_allowed', 'This AI tool cannot connect.'],
    ['/connect?problem=ended', 'This request has ended.'],
    ['/connect', 'This request has ended.'],
  ])('%s explains the problem', (address, text) => {
    renderAt(address, <ConnectScreen />);
    expect(screen.getByRole('alert')).toHaveTextContent(text);
  });
});
