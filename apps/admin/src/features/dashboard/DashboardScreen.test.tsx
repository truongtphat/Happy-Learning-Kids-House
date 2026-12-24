import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { lessonListItem } from '../lessons/lesson-list-item.fixture';
import { getCurrentStaffId, listLessons } from '../lessons/lessons-api';
import { useSession } from '../session/session';
import { DashboardScreen } from './DashboardScreen';

vi.mock('../session/session', () => ({ useSession: vi.fn() }));
vi.mock('../lessons/lessons-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lessons/lessons-api')>()),
  listLessons: vi.fn(),
  getCurrentStaffId: vi.fn(),
}));

function renderScreen() {
  return render(
    <MemoryRouter>
      <DashboardScreen />
    </MemoryRouter>,
  );
}

describe('DashboardScreen', () => {
  beforeEach(() => {
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'admin' });
    vi.mocked(getCurrentStaffId).mockResolvedValue({ ok: true, data: 'me' });
  });

  it('lists what to review, what to finish and how much is live', async () => {
    const draft = lessonListItem({
      id: 'draft',
      title: { en: 'First letters', vi: 'Chữ cái' },
      latestStatus: 'draft',
      latestAuthorId: 'me',
      currentPublishedVersion: null,
    });
    vi.mocked(listLessons).mockResolvedValue({
      ok: true,
      data: { lessons: [lessonListItem(), draft], hasMore: false },
    });
    renderScreen();

    expect(await screen.findByRole('link', { name: 'Review: Counting to ten' })).toHaveAttribute(
      'href',
      '/lessons/lesson-1/versions/3',
    );
    expect(screen.getByRole('link', { name: 'Continue: First letters' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Live lessons by island' })).toHaveTextContent(
      'Math Island1 / 2',
    );
  });

  it('says so when nothing is waiting', async () => {
    const published = lessonListItem({ latestStatus: 'published' });
    vi.mocked(listLessons).mockResolvedValue({
      ok: true,
      data: { lessons: [published], hasMore: false },
    });
    renderScreen();

    expect(screen.getByRole('status')).toHaveTextContent('Loading lessons…');
    expect(await screen.findByText('Nothing is waiting for you.')).toBeInTheDocument();
  });

  it('shows the mapped error when loading fails', async () => {
    vi.mocked(listLessons).mockResolvedValue({ ok: false, errorKey: 'errors.offline' });
    renderScreen();

    expect(await screen.findByRole('alert')).toHaveTextContent(/^No connection/);
  });
});
