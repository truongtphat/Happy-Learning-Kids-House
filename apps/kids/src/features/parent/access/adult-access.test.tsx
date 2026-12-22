import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GrownUpPinSection } from '../settings/GrownUpPinSection';
import * as api from './access-api';
import { ChildAccess } from './ChildAccess';

vi.mock('./access-api', () => ({
  getPass: vi.fn(),
  openPass: vi.fn(),
  endPass: vi.fn(),
  createLinkCode: vi.fn(),
  listDevices: vi.fn(),
  disconnectDevice: vi.fn(),
  getGrownUpPin: vi.fn(),
  setGrownUpPin: vi.fn(),
}));

const CHILD = { id: 'child-1', nickname: 'Mia' };
const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const ok = (data: unknown) => ({ ok: true, data }) as never;
const pass = (days: number, renewedOnDevice = false) =>
  ok({ endsAt: inDays(days), active: days > 0, renewedOnDevice });
const noPass = ok({ endsAt: null, active: false, renewedOnDevice: false });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.listDevices).mockResolvedValue(ok([]));
});

describe('ChildAccess', () => {
  it('opensForAMonthByDefaultWithThePassword', async () => {
    vi.mocked(api.getPass).mockResolvedValue(noPass);
    vi.mocked(api.openPass).mockResolvedValue(pass(30));
    render(<ChildAccess child={CHILD} onPlay={vi.fn()} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Open for Mia' }));
    expect(screen.queryByRole('button', { name: 'Play as Mia' })).toBeNull();
    expect(screen.getByRole('radio', { name: '1 month' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Open' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Your account password'), 'a-long-password');
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    expect(await screen.findByRole('button', { name: 'Play as Mia' })).toBeInTheDocument();
    const [childId, endsAt, password] = vi.mocked(api.openPass).mock.calls[0]!;
    expect([childId, password]).toEqual(['child-1', 'a-long-password']);
    expect(endsAt.getTime()).toBeGreaterThan(Date.parse(inDays(27)));
  });

  it('showsAWrongPassword', async () => {
    vi.mocked(api.getPass).mockResolvedValue(noPass);
    vi.mocked(api.openPass).mockResolvedValue({
      ok: false,
      status: 401,
      errorKey: 'access.errors.wrongPassword',
    });
    render(<ChildAccess child={CHILD} onPlay={vi.fn()} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Open for Mia' }));
    await userEvent.type(screen.getByLabelText('Your account password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That password is not right.');
  });

  it('warnsOnlyWhenAccessEndsSoon', async () => {
    vi.mocked(api.getPass).mockResolvedValueOnce(pass(2, true)).mockResolvedValueOnce(pass(20));
    const { unmount } = render(<ChildAccess child={CHILD} onPlay={vi.fn()} />);
    expect(await screen.findByText(/Access ends soon/)).toBeInTheDocument();
    expect(screen.getByText(/Renewed on your child's device/)).toBeInTheDocument();
    unmount();

    render(<ChildAccess child={CHILD} onPlay={vi.fn()} />);
    expect(await screen.findByText(/Open until/)).toBeInTheDocument();
    expect(screen.queryByText(/Access ends soon/)).toBeNull();
  });

  it('endsAccess', async () => {
    vi.mocked(api.getPass).mockResolvedValue(pass(20));
    vi.mocked(api.endPass).mockResolvedValue(ok(undefined));
    render(<ChildAccess child={CHILD} onPlay={vi.fn()} />);
    await userEvent.click(await screen.findByRole('button', { name: 'End access' }));
    expect(await screen.findByRole('button', { name: 'Open for Mia' })).toBeInTheDocument();
  });

  it('canDisconnectADeviceAfterThePassHasEnded', async () => {
    vi.mocked(api.getPass).mockResolvedValue(noPass);
    vi.mocked(api.listDevices).mockResolvedValue(
      ok([{ id: 'd1', deviceKind: 'phone', linkedAt: inDays(-3), lastSeenAt: inDays(-1) }]),
    );
    render(<ChildAccess child={CHILD} onPlay={vi.fn()} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Other devices' }));
    expect(await screen.findByRole('button', { name: 'Disconnect' })).toBeInTheDocument();
  });

  it('showsACodeForAnotherDeviceAndDisconnectsOne', async () => {
    const tablet = { id: 'd1', deviceKind: 'tablet', linkedAt: inDays(-3), lastSeenAt: inDays(0) };
    vi.mocked(api.getPass).mockResolvedValue(pass(20));
    vi.mocked(api.listDevices)
      .mockResolvedValueOnce(ok([tablet]))
      .mockResolvedValue(ok([]));
    vi.mocked(api.createLinkCode).mockResolvedValue(ok({ code: 'ABCD2345', expiresAt: inDays(0) }));
    vi.mocked(api.disconnectDevice).mockResolvedValue(ok(undefined));
    render(<ChildAccess child={CHILD} onPlay={vi.fn()} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Other devices' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Add a device' }));
    expect(await screen.findByText('ABCD-2345')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /QR code/ })).toBeInTheDocument();

    const devices = screen.getByRole('list', { name: 'Connected devices' });
    await userEvent.click(within(devices).getByRole('button', { name: 'Disconnect' }));
    expect(api.disconnectDevice).toHaveBeenCalledWith('child-1', 'd1');
    await vi.waitFor(() => expect(screen.queryByRole('list')).toBeNull());
  });
});

describe('GrownUpPinSection', () => {
  it('savesSixDigitsWithThePassword', async () => {
    vi.mocked(api.getGrownUpPin).mockResolvedValue(ok({ isSet: false }));
    vi.mocked(api.setGrownUpPin).mockResolvedValue(ok(undefined));
    render(<GrownUpPinSection />);

    await userEvent.type(screen.getByLabelText('Choose 6 digits'), '49a3817');
    await userEvent.type(screen.getByLabelText('Your account password'), 'a-long-password');
    await userEvent.click(screen.getByRole('button', { name: 'Save PIN' }));

    expect(api.setGrownUpPin).toHaveBeenCalledWith('493817', 'a-long-password');
    expect(await screen.findByRole('status')).toHaveTextContent('PIN saved.');
  });
});
