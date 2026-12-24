import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../shared/i18n/i18n';
import { useSession } from '../session/session';
import { lessonListItem } from './lesson-list-item.fixture';
import { LessonListScreen } from './LessonListScreen';
import { getCurrentStaffId, listLessons } from './lessons-api';

vi.mock('../session/session', () => ({ useSession: vi.fn() }));
vi.mock('./lessons-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./lessons-api')>()),
  listLessons: vi.fn(),
  getCurrentStaffId: vi.fn(),
}));

function Address() {
  return <span data-testid="address">{useLocation().search}</span>;
}

function renderScreen(path = '/lessons') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LessonListScreen />
      <Address />
    </MemoryRouter>,
  );
}

describe('LessonListScreen', () => {
  beforeEach(() => {
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'reviewer' });
    vi.mocked(getCurrentStaffId).mockResolvedValue({ ok: true, data: 'me' });
    vi.mocked(listLessons).mockReset();
  });

  it('shows both titles, the place, the published version, the status and one action', async () => {
    vi.mocked(listLessons).mockResolvedValue({ ok: true, data: [lessonListItem()] });
    renderScreen();

    expect(await screen.findByRole('link', { name: 'Review: Counting to ten' })).toHaveAttribute(
      'href',
      '/lessons/lesson-1/versions/3',
    );
    expect(screen.getByText('Đếm đến mười')).toHaveAttribute('lang', 'vi');
    expect(screen.getByRole('table', { name: 'Math Island · Counting' })).toBeInTheDocument();
    expect(screen.getByText('Version 2')).toBeInTheDocument();
    expect(screen.getByText('In review')).toBeInTheDocument();
  });

  it('puts the Vietnamese title first when the Studio is in Vietnamese', async () => {
    await i18n.changeLanguage('vi');
    vi.mocked(listLessons).mockResolvedValue({ ok: true, data: [lessonListItem()] });
    renderScreen();

    expect(await screen.findByText('Đếm đến mười')).not.toHaveAttribute('lang');
    expect(screen.getByText('Counting to ten')).toHaveAttribute('lang', 'en');
  });

  it('opens a lesson without versions on its version list', async () => {
    const untouched = lessonListItem({ latestVersion: null, latestStatus: null });
    vi.mocked(listLessons).mockResolvedValue({ ok: true, data: [untouched] });
    renderScreen();

    expect(await screen.findByRole('link', { name: 'Open: Counting to ten' })).toHaveAttribute(
      'href',
      '/lessons/lesson-1',
    );
  });

  it('searches and filters, and keeps both in the address', async () => {
    const letters = lessonListItem({
      id: 'letters',
      title: { en: 'First letters', vi: 'Chữ cái' },
      latestStatus: 'draft',
    });
    vi.mocked(listLessons).mockResolvedValue({ ok: true, data: [lessonListItem(), letters] });
    renderScreen();

    await userEvent.type(
      await screen.findByRole('searchbox', { name: 'Find a lesson' }),
      'chu cai',
    );
    expect(screen.queryByText('Counting to ten')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Draft 1' }));

    expect(screen.getByText('First letters')).toBeInTheDocument();
    expect(screen.getByTestId('address')).toHaveTextContent('?q=chu+cai&status=draft');
  });

  it('starts from the address and can clear a search without results', async () => {
    vi.mocked(listLessons).mockResolvedValue({ ok: true, data: [lessonListItem()] });
    renderScreen('/lessons?q=zebra&status=draft');

    expect(await screen.findByText(/^No lesson matches/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(screen.getByText('Counting to ten')).toBeInTheDocument();
    expect(screen.getByTestId('address')).toBeEmptyDOMElement();
  });

  it('shows the empty state when there are no lessons', async () => {
    vi.mocked(listLessons).mockResolvedValue({ ok: true, data: [] });
    renderScreen();

    expect(screen.getByRole('status')).toHaveTextContent('Loading lessons…');
    expect(await screen.findByText('No lessons yet.')).toBeInTheDocument();
  });

  it('shows the mapped error when loading fails', async () => {
    vi.mocked(listLessons).mockResolvedValue({ ok: false, errorKey: 'errors.offline' });
    renderScreen();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No connection. Check your network and try again.',
    );
  });
});
