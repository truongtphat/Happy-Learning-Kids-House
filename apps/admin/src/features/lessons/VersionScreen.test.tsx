import '../../shared/i18n/i18n';

import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSession } from '../session/session';
import {
  CHANGED_SINCE,
  createDraft,
  getCurrentStaffId,
  getLesson,
  getVersion,
  saveContent,
  transitionVersion,
} from './lessons-api';
import { VersionScreen } from './VersionScreen';

vi.mock('../editor/goals-api');

vi.mock('../session/session', () => ({ useSession: vi.fn() }));
vi.mock('./lessons-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./lessons-api')>()),
  createDraft: vi.fn(),
  getLesson: vi.fn(),
  getVersion: vi.fn(),
  getCurrentStaffId: vi.fn(),
  saveContent: vi.fn(),
  transitionVersion: vi.fn(),
}));

const STAFF_ID = 'staff-1';

function version(status: string, authorId: string, content: unknown = { title: 'Counting' }) {
  return {
    version: 2,
    status,
    authorId,
    reviewerId: null,
    reviewNote: null,
    pictures: [],
    publishedAt: null,
    content,
    contentHash: `hash of ${JSON.stringify(content)}`,
    madeWith: null,
    reviewNotes: [],
  };
}

function renderScreen() {
  const router = createMemoryRouter(
    [{ path: '/lessons/:lessonId/versions/:version', element: <VersionScreen /> }],
    { initialEntries: ['/lessons/lesson-1/versions/2'] },
  );
  return render(<RouterProvider router={router} />);
}

function givenSession(
  role: string,
  status: string,
  authorId: string,
  content: unknown = { title: 'Counting' },
) {
  vi.mocked(useSession).mockReturnValue({ status: 'signedIn', role });
  vi.mocked(getCurrentStaffId).mockResolvedValue({ ok: true, data: STAFF_ID });
  vi.mocked(getLesson).mockResolvedValue({
    ok: true,
    data: {
      title: { en: 'Counting', vi: 'Đếm' },
      versions: [{ version: 1 }, { version: 2 }],
    } as never,
  });
  vi.mocked(getVersion).mockResolvedValue({
    ok: true,
    data: version(status, authorId, content) as never,
  });
}

describe('VersionScreen', () => {
  beforeEach(() => {
    vi.mocked(getVersion).mockReset();
    vi.mocked(getCurrentStaffId).mockReset();
    vi.mocked(saveContent).mockReset();
    vi.mocked(transitionVersion).mockReset();
  });

  it("shows only the buttons a reviewer may use on someone else's review", async () => {
    givenSession('reviewer', 'in_review', 'other-author');
    renderScreen();

    expect(await screen.findByRole('button', { name: 'Approve and publish' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Request changes' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit for review' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Archive' })).not.toBeInTheDocument();
  });

  it('hides publishing from a reviewer who wrote the version', async () => {
    givenSession('reviewer', 'in_review', STAFF_ID);
    renderScreen();

    await screen.findByRole('button', { name: 'Request changes' });
    expect(screen.queryByRole('button', { name: 'Approve and publish' })).not.toBeInTheDocument();
  });

  it('requires a note before requesting changes', async () => {
    givenSession('reviewer', 'in_review', 'other-author');
    vi.mocked(transitionVersion).mockResolvedValue({ ok: true, data: {} as never });
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: 'Request changes' }));
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toBeDisabled();

    await userEvent.type(screen.getByLabelText(/Note for the author/), 'Add a hint');
    expect(send).toBeEnabled();
    await userEvent.click(send);

    expect(transitionVersion).toHaveBeenCalledWith('lesson-1', 2, 'draft', { note: 'Add a hint' });
    expect(await screen.findByText('Sent back to the author')).toBeInTheDocument();
  });

  it('asks before publishing', async () => {
    givenSession('reviewer', 'in_review', 'other-author');
    vi.mocked(transitionVersion).mockResolvedValue({ ok: true, data: {} as never });
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: 'Approve and publish' }));
    expect(transitionVersion).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog', { name: 'Publish this lesson?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Approve and publish' }));

    expect(transitionVersion).toHaveBeenCalledWith('lesson-1', 2, 'published', {
      contentHash: 'hash of {"title":"Counting"}',
    });
  });

  it('shows a reviewer the lesson, read-only', async () => {
    givenSession('reviewer', 'in_review', 'other-author', buildLessonPack());
    renderScreen();

    expect(await screen.findByLabelText('Objective (English)')).toBeDisabled();
    expect(await screen.findByRole('heading', { name: 'Counting' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Advanced JSON' })).not.toBeInTheDocument();
  });

  it('shows the author what the reviewer asked for', async () => {
    givenSession('author', 'draft', STAFF_ID, buildLessonPack());
    vi.mocked(getVersion).mockResolvedValue({
      ok: true,
      data: { ...version('draft', STAFF_ID, buildLessonPack()), reviewNote: 'Add a hint' } as never,
    });
    renderScreen();

    expect(await screen.findByText(/Add a hint/)).toBeInTheDocument();
  });

  it('opens a new draft with its own content, not that of the version before', async () => {
    givenSession('author', 'published', STAFF_ID);
    vi.mocked(getVersion).mockImplementation(async (_lessonId, number) => {
      const content = buildLessonPack({ objective: { en: `Text of version ${number}` } });
      const status = number === 2 ? 'published' : 'draft';
      return { ok: true, data: version(status, STAFF_ID, content) as never };
    });
    vi.mocked(createDraft).mockResolvedValue({ ok: true, data: { version: 3 } as never });
    renderScreen();
    await userEvent.click(await screen.findByRole('button', { name: 'New draft' }));

    expect(await screen.findByDisplayValue('Text of version 3')).toBeEnabled();
    expect(screen.queryByDisplayValue('Text of version 2')).not.toBeInTheDocument();
  });

  it('starts a new draft from the latest published version only', async () => {
    givenSession('author', 'published', STAFF_ID, buildLessonPack());
    vi.mocked(createDraft).mockResolvedValue({ ok: true, data: { version: 3 } as never });
    const { unmount } = renderScreen();
    await userEvent.click(await screen.findByRole('button', { name: 'New draft' }));
    expect(createDraft).toHaveBeenCalledWith('lesson-1');
    unmount();

    vi.mocked(getLesson).mockResolvedValue({
      ok: true,
      data: { title: { en: 'Counting', vi: 'Đếm' }, versions: [{ version: 3 }] } as never,
    });
    renderScreen();
    await screen.findByRole('heading', { name: 'Counting' });
    expect(screen.queryByRole('button', { name: 'New draft' })).not.toBeInTheDocument();
  });

  it('blocks saving content that is not valid JSON', async () => {
    givenSession('admin', 'draft', STAFF_ID);
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: 'Advanced JSON' }));
    fireEvent.change(screen.getByLabelText('Lesson content (JSON)'), {
      target: { value: '{ not json' },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The content is not valid JSON. Fix it and save again.',
    );
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeDisabled();
    expect(saveContent).not.toHaveBeenCalled();
  });

  it('lets the author of a draft submit it for review', async () => {
    givenSession('author', 'draft', STAFF_ID, buildLessonPack());
    vi.mocked(transitionVersion).mockResolvedValue({ ok: true, data: {} as never });
    renderScreen();

    await userEvent.click(await screen.findByRole('button', { name: 'Submit for review' }));

    expect(transitionVersion).toHaveBeenCalledWith('lesson-1', 2, 'in_review', {});
  });

  it('publishes what is on the screen, and shows the newest when it changed meanwhile', async () => {
    givenSession('admin', 'in_review', 'other-author', { title: 'Old' });
    vi.mocked(transitionVersion).mockResolvedValue({ ok: false, errorKey: CHANGED_SINCE });
    renderScreen();
    await screen.findByRole('button', { name: 'Approve and publish' });
    vi.mocked(getVersion).mockResolvedValue({
      ok: true,
      data: version('in_review', 'other-author', { title: 'New' }) as never,
    });

    const publish = async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Approve and publish' }));
      const dialog = within(screen.getByRole('dialog'));
      await userEvent.click(dialog.getByRole('button', { name: 'Approve and publish' }));
    };
    await publish();
    expect(transitionVersion).toHaveBeenLastCalledWith('lesson-1', 2, 'published', {
      note: undefined,
      contentHash: 'hash of {"title":"Old"}',
    });
    expect(await screen.findByText(/This changed since you opened it/)).toBeInTheDocument();

    await publish();
    expect(transitionVersion).toHaveBeenLastCalledWith('lesson-1', 2, 'published', {
      note: undefined,
      contentHash: 'hash of {"title":"New"}',
    });
  });

  it('lists what the server found, with its place', async () => {
    givenSession('admin', 'in_review', 'other-author');
    vi.mocked(transitionVersion).mockResolvedValue({
      ok: false,
      errorKey: 'lessons.errors.notReady',
      problems: [
        { code: 'link', path: 'activities.1.prompt.vi', text: 'x' },
        { code: 'new_code', path: 'objective.en', text: 'Words of the server.' },
      ],
    });
    renderScreen();
    await userEvent.click(await screen.findByRole('button', { name: 'Approve and publish' }));
    const dialog = within(screen.getByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Approve and publish' }));

    const list = await screen.findByText(/Web addresses are not possible/);
    expect(list).toHaveTextContent(/2 · Web addresses/);
    expect(screen.getByText(/Words of the server\. \(objective\.en\)/)).toBeInTheDocument();
  });

  it('points the reviewer to unclear places', async () => {
    givenSession('reviewer', 'in_review', 'other-author');
    vi.mocked(getVersion).mockResolvedValue({
      ok: true,
      data: {
        ...version('in_review', 'other-author'),
        reviewNotes: [{ code: 'maybe_phone', path: 'activities.0.hint.en', text: 'x' }],
      } as never,
    });
    renderScreen();

    expect(await screen.findByText('Please look at these places:')).toBeInTheDocument();
    expect(screen.getByText(/This could be a phone number/)).toBeInTheDocument();
  });
});
