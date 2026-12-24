import { changeLanguage } from '@dreamylearn/language/i18n';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type ChildProfile, saveTimeLimit } from '../children-api';
import { deleteAccount, exportAccount } from './account-api';
import { downloadJson } from './download-json';
import { SettingsScreen } from './SettingsScreen';

vi.mock('@dreamylearn/language/i18n', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@dreamylearn/language/i18n')>()),
  changeLanguage: vi.fn(),
}));
vi.mock('../children-api', () => ({ saveTimeLimit: vi.fn() }));
vi.mock('./account-api', () => ({ exportAccount: vi.fn(), deleteAccount: vi.fn() }));
vi.mock('./GrownUpPinSection', () => ({ GrownUpPinSection: () => null }));
vi.mock('./download-json', () => ({ downloadJson: vi.fn() }));
vi.mock('../session', () => ({ logout: vi.fn() }));
vi.mock('../../progress/clear-account-data', () => ({ clearAccountLocalData: vi.fn() }));

const CHILD = { id: 'child-1', nickname: 'Mia' } as ChildProfile;

const mockedExport = vi.mocked(exportAccount);
const mockedDelete = vi.mocked(deleteAccount);
const mockedChangeLanguage = vi.mocked(changeLanguage);
const mockedDownload = vi.mocked(downloadJson);

describe('SettingsScreen', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('changesTheLanguage', async () => {
    render(<SettingsScreen onAccountDeleted={vi.fn()} />);

    await userEvent.selectOptions(screen.getByRole('combobox', { name: /app language/i }), 'vi');

    expect(mockedChangeLanguage).toHaveBeenCalledWith('vi');
  });

  it('savesTheTimeLimitPerChild', async () => {
    vi.mocked(saveTimeLimit).mockResolvedValue({ ok: true, data: undefined } as never);
    render(<SettingsScreen child={CHILD} onAccountDeleted={vi.fn()} />);

    await userEvent.selectOptions(screen.getByRole('combobox', { name: /daily play time/i }), '30');

    expect(saveTimeLimit).toHaveBeenCalledWith('child-1', 30);
    expect(await screen.findByRole('status')).toHaveTextContent(/saved/i);
  });

  it('saysSoWhenTheTimeLimitWasNotSaved', async () => {
    vi.mocked(saveTimeLimit).mockResolvedValue({
      ok: false,
      status: 0,
      errorKey: 'account.errors.network',
    });
    render(<SettingsScreen child={CHILD} onAccountDeleted={vi.fn()} />);

    await userEvent.selectOptions(screen.getByRole('combobox', { name: /daily play time/i }), '30');

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('hidesTheTimeLimitWithoutAChild', () => {
    render(<SettingsScreen onAccountDeleted={vi.fn()} />);

    expect(screen.queryByRole('combobox', { name: /daily play time/i })).toBeNull();
  });

  it('exportsAndDownloads', async () => {
    const payload = { children: [] };
    mockedExport.mockResolvedValue({ ok: true, data: payload } as never);
    render(<SettingsScreen onAccountDeleted={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: /download all data/i }));

    expect(await screen.findByText(/your file is ready/i)).toBeInTheDocument();
    expect(mockedDownload).toHaveBeenCalledOnce();
    expect(mockedDownload).toHaveBeenCalledWith('dreamylearn-export.json', payload);
  });

  it('deleteNeedsAPasswordAndConfirm', async () => {
    render(<SettingsScreen onAccountDeleted={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: /delete my account/i }));
    const confirm = screen.getByRole('button', { name: /delete everything/i });
    expect(confirm).toBeDisabled();

    await userEvent.type(screen.getByLabelText(/type your password/i), 'secret-pass');
    expect(confirm).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: /keep my account/i }));
    expect(screen.queryByLabelText(/type your password/i)).toBeNull();
  });

  it('deleteSuccessSignsOut', async () => {
    mockedDelete.mockResolvedValue({ ok: true, data: undefined } as never);
    const onAccountDeleted = vi.fn();
    render(<SettingsScreen onAccountDeleted={onAccountDeleted} />);

    await userEvent.click(screen.getByRole('button', { name: /delete my account/i }));
    await userEvent.type(screen.getByLabelText(/type your password/i), 'secret-pass');
    await userEvent.click(screen.getByRole('button', { name: /delete everything/i }));

    expect(mockedDelete).toHaveBeenCalledWith('secret-pass');
    await vi.waitFor(() => expect(onAccountDeleted).toHaveBeenCalledOnce());
  });

  it('wrongPasswordShowsItsMessage', async () => {
    mockedDelete.mockResolvedValue({ ok: false, status: 401, errorKey: 'wrong' } as never);
    const onAccountDeleted = vi.fn();
    render(<SettingsScreen onAccountDeleted={onAccountDeleted} />);

    await userEvent.click(screen.getByRole('button', { name: /delete my account/i }));
    await userEvent.type(screen.getByLabelText(/type your password/i), 'wrong-pass');
    await userEvent.click(screen.getByRole('button', { name: /delete everything/i }));

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText(/that password is not right/i)).toBeInTheDocument();
    expect(onAccountDeleted).not.toHaveBeenCalled();
  });
});
