import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listChildren } from './children-api';
import { ParentTabs } from './ParentTabs';

vi.mock('./children-api', () => ({ listChildren: vi.fn() }));

vi.mock('./ChildrenScreen', () => ({
  ChildrenScreen: () => <p>children-screen</p>,
}));

const dashboardSpy = vi.fn();
vi.mock('./dashboard/DashboardScreen', () => ({
  DashboardScreen: (props: { child: { id: string } }) => {
    dashboardSpy(props.child);
    return <p>dashboard-screen</p>;
  },
}));

vi.mock('./paths/PathsScreen', () => ({
  PathsScreen: ({ onUnsavedChange }: { onUnsavedChange: (unsaved: boolean) => void }) => (
    <button onClick={() => onUnsavedChange(true)}>change a path</button>
  ),
}));

const settingsSpy = vi.fn();
vi.mock('./settings/SettingsScreen', () => ({
  SettingsScreen: (props: { child?: { id: string }; onAccountDeleted: () => void }) => {
    settingsSpy(props);
    return <p>settings-screen</p>;
  },
}));

const FIRST_CHILD = { id: 'child-1', nickname: 'Mia' };
const SECOND_CHILD = { id: 'child-2', nickname: 'Leo' };

const mockedListChildren = vi.mocked(listChildren);

function renderTabs(onAccountDeleted = vi.fn()) {
  render(<ParentTabs onPlay={vi.fn()} onAccountDeleted={onAccountDeleted} />);
  return userEvent.setup();
}

describe('ParentTabs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedListChildren.mockResolvedValue({
      ok: true,
      data: [FIRST_CHILD, SECOND_CHILD] as never,
    });
  });

  it('startsOnChildren', async () => {
    renderTabs();

    expect(screen.getByRole('tab', { name: 'Children' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText('children-screen')).toBeInTheDocument();
  });

  it('switchesToProgressAndShowsTheFirstChild', async () => {
    const user = renderTabs();

    await user.click(screen.getByRole('tab', { name: 'Progress' }));

    expect(await screen.findByText('dashboard-screen')).toBeInTheDocument();
    expect(dashboardSpy).toHaveBeenLastCalledWith(FIRST_CHILD);
  });

  it('changingTheChildUpdatesTheDashboard', async () => {
    const user = renderTabs();
    await user.click(screen.getByRole('tab', { name: 'Progress' }));
    await screen.findByText('dashboard-screen');

    await user.selectOptions(screen.getByRole('combobox'), SECOND_CHILD.id);

    expect(dashboardSpy).toHaveBeenLastCalledWith(SECOND_CHILD);
  });

  it('progressWithoutChildrenShowsAHint', async () => {
    mockedListChildren.mockResolvedValue({ ok: true, data: [] as never });
    const user = renderTabs();

    await user.click(screen.getByRole('tab', { name: 'Progress' }));

    expect(await screen.findByText('Add a child first to see this page.')).toBeInTheDocument();
    expect(within(screen.getByRole('tabpanel')).queryByRole('combobox')).toBeNull();
  });

  it('asksBeforeLeavingAnUnsavedPath', async () => {
    const user = renderTabs();
    await user.click(screen.getByRole('tab', { name: 'Paths' }));
    await user.click(await screen.findByRole('button', { name: 'change a path' }));

    await user.click(screen.getByRole('tab', { name: 'Children' }));
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('tab', { name: 'Paths' })).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('tab', { name: 'Children' }));
    await user.click(await screen.findByRole('button', { name: 'Leave' }));
    expect(await screen.findByText('children-screen')).toBeInTheDocument();
  });

  it('settingsPassesTheAccountDeletedCallback', async () => {
    const onAccountDeleted = vi.fn();
    const user = renderTabs(onAccountDeleted);
    await user.click(screen.getByRole('tab', { name: 'Settings' }));

    expect(await screen.findByText('settings-screen')).toBeInTheDocument();
    const lastProps = settingsSpy.mock.lastCall?.[0] as { onAccountDeleted: () => void };
    lastProps.onAccountDeleted();

    expect(onAccountDeleted).toHaveBeenCalledTimes(1);
  });
});
