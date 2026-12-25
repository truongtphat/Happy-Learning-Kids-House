import '../../shared/i18n/i18n';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';

import { useSession } from '../session/session';
import { listInboxLessons, listProposals } from './inbox-api';
import { InboxScreen } from './InboxScreen';
import { INBOX_LESSON, ok, PROPOSAL_ITEM } from './testing';

vi.mock('../session/session', () => ({ useSession: vi.fn() }));
vi.mock('./inbox-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./inbox-api')>()),
  listInboxLessons: vi.fn(),
  listProposals: vi.fn(),
}));

const renderScreen = () =>
  render(
    <MemoryRouter>
      <InboxScreen />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'admin' });
  vi.mocked(listInboxLessons).mockResolvedValue(ok([INBOX_LESSON]));
  vi.mocked(listProposals).mockResolvedValue(ok([PROPOSAL_ITEM]));
});

// Attack D12: nobody is led to accept a long list without looking.
it('lists the oldest first, each opening on its own', async () => {
  vi.mocked(listProposals).mockResolvedValue(
    ok([
      PROPOSAL_ITEM,
      { ...PROPOSAL_ITEM, id: 'p0', title: 'First', createdAt: '2026-12-01T08:00:00Z' },
    ]),
  );
  renderScreen();

  const links = await screen.findAllByRole('link');
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '/inbox/p0',
    '/inbox/lessons/l1/2',
    '/inbox/p1',
  ]);
  expect(listProposals).toHaveBeenCalledWith('open');
  expect(screen.getByText('Made with Codex by Minh')).toBeInTheDocument();
  const buttons = screen.getAllByRole('button').map((button) => button.textContent);
  expect(buttons).toEqual(['All 3', 'Idea 2', 'Lesson 1']);
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
});

it('filters by kind and person', async () => {
  renderScreen();
  await userEvent.click(await screen.findByRole('button', { name: 'Idea 1' }));
  expect(screen.queryByText('Counting to ten')).not.toBeInTheDocument();

  await userEvent.selectOptions(screen.getByLabelText('Made by'), 'Minh');
  expect(screen.getByText('Nothing fits these filters.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'All 1' }));
  expect(screen.getByText('Counting to ten')).toBeInTheDocument();
});

it('says when nothing waits', async () => {
  vi.mocked(listInboxLessons).mockResolvedValue(ok([]));
  vi.mocked(listProposals).mockResolvedValue(ok([]));
  renderScreen();
  expect(await screen.findByText('Nothing is waiting for a decision.')).toBeInTheDocument();
});

it('shows contributors all their own work with state and note', async () => {
  vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'contributor' });
  vi.mocked(listProposals).mockResolvedValue(
    ok([{ ...PROPOSAL_ITEM, status: 'declined', note: 'Shorter, please' }]),
  );
  renderScreen();

  const row = (await screen.findByText('A music island')).closest('li')!;
  expect(listProposals).toHaveBeenCalledWith(undefined);
  expect(row).toHaveTextContent('Declined');
  expect(row).toHaveTextContent('Note for you: Shorter, please');
  expect(within(row).getByRole('link', { name: 'Open: A music island' })).toBeInTheDocument();
});
