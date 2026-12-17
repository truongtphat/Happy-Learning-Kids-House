import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSession } from '../session/session';
import { LessonDetailScreen } from './LessonDetailScreen';
import { createDraft, getLesson } from './lessons-api';

vi.mock('../session/session', () => ({ useSession: vi.fn() }));
vi.mock('./lessons-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./lessons-api')>()),
  getLesson: vi.fn(),
  createDraft: vi.fn(),
}));

const LESSON = {
  id: 'lesson-1',
  slug: 'counting-to-ten',
  levelId: 'level-1',
  title: { en: 'Counting to ten', vi: 'Đếm đến mười' },
  currentPublishedVersion: 1,
  versions: [
    {
      version: 1,
      status: 'published',
      authorId: 'a',
      reviewerId: 'r',
      reviewNote: null,
      publishedAt: null,
    },
    {
      version: 2,
      status: 'draft',
      authorId: 'a',
      reviewerId: null,
      reviewNote: null,
      publishedAt: null,
    },
  ],
};

function renderScreen() {
  return render(
    <MemoryRouter initialEntries={['/lessons/lesson-1']}>
      <Routes>
        <Route path="/lessons/:lessonId" element={<LessonDetailScreen />} />
        <Route path="/lessons/:lessonId/versions/:version" element={<p>Version page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('LessonDetailScreen', () => {
  beforeEach(() => {
    vi.mocked(getLesson).mockReset();
    vi.mocked(createDraft).mockReset();
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'author' });
    vi.mocked(getLesson).mockResolvedValue({ ok: true, data: LESSON as never });
  });

  it('lists the versions with their statuses', async () => {
    renderScreen();

    expect(await screen.findByRole('link', { name: 'Version 2' })).toHaveAttribute(
      'href',
      '/lessons/lesson-1/versions/2',
    );
    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByText('Published')).toBeInTheDocument();
  });

  it('creates a draft and navigates to it', async () => {
    vi.mocked(createDraft).mockResolvedValue({ ok: true, data: { version: 3 } as never });
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: 'New draft' }));

    expect(createDraft).toHaveBeenCalledWith('lesson-1');
    expect(await screen.findByText('Version page')).toBeInTheDocument();
  });

  it('hides the new draft button from reviewers', async () => {
    vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role: 'reviewer' });
    renderScreen();

    await screen.findByRole('link', { name: 'Version 1' });
    expect(screen.queryByRole('button', { name: 'New draft' })).not.toBeInTheDocument();
  });
});
