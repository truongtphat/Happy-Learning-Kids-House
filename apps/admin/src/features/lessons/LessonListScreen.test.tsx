import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LessonListScreen } from './LessonListScreen';
import { listLessons } from './lessons-api';

vi.mock('./lessons-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./lessons-api')>()),
  listLessons: vi.fn(),
}));

const LESSON = {
  id: 'lesson-1',
  slug: 'counting-to-ten',
  levelId: 'level-1',
  title: { en: 'Counting to ten', vi: 'Đếm đến mười' },
  currentPublishedVersion: 2,
  latestVersion: 3,
  latestStatus: 'in_review',
  latestAuthorId: 'staff-1',
  islandSlug: 'math',
  islandName: { en: 'Math Island', vi: 'Đảo Toán' },
  levelTitle: { en: 'Counting', vi: 'Đếm số' },
  islandSort: 2,
  levelSort: 1,
  lessonSort: 1,
};

function renderScreen() {
  return render(
    <MemoryRouter>
      <LessonListScreen />
    </MemoryRouter>,
  );
}

describe('LessonListScreen', () => {
  beforeEach(() => {
    vi.mocked(listLessons).mockReset();
  });

  it('renders a row per lesson with title, published version and latest status', async () => {
    vi.mocked(listLessons).mockResolvedValue({ ok: true, data: [LESSON] });
    renderScreen();

    expect(await screen.findByRole('link', { name: 'Counting to ten' })).toHaveAttribute(
      'href',
      '/lessons/lesson-1',
    );
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('In review')).toBeInTheDocument();
  });

  it('shows the empty state when there are no lessons', async () => {
    vi.mocked(listLessons).mockResolvedValue({ ok: true, data: [] });
    renderScreen();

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
