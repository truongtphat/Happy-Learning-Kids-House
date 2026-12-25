import type { LessonPack } from '@dreamylearn/lesson-schema';
import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../shared/i18n/i18n';
import { useDrawing } from '../art-corner/drawings/use-drawing';
import { ART_CORNER, buildDrawing } from '../art-corner/testing';
import { recordCompletion, recordEvent } from '../progress';
import { PreviewScreen } from './PreviewScreen';
import { usePreviewLesson } from './use-preview-lesson';

vi.mock('./use-preview-lesson', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./use-preview-lesson')>()),
  usePreviewLesson: vi.fn(),
}));
vi.mock('../progress', () => ({
  recordEvent: vi.fn(async () => ({})),
  recordCompletion: vi.fn(async () => ({})),
}));

const NO_PICTURES = {};

const pack = buildLessonPack({
  lessonId: 'lang-letters-01',
  activities: [SAMPLE_ACTIVITIES['tap-choice']],
});

function ready(lesson: LessonPack, extra: { startAt?: number; language?: 'en' | 'vi' } = {}) {
  return {
    status: 'ready' as const,
    receivedAt: 1,
    pack: lesson,
    startAt: 0,
    pictures: NO_PICTURES,
    ...extra,
  };
}

function renderPreview() {
  const router = createMemoryRouter([{ path: '/preview', element: <PreviewScreen /> }], {
    initialEntries: ['/preview'],
  });
  render(<RouterProvider router={router} />);
}

vi.mock('../art-corner/drawings/use-drawing', () => ({
  useDrawing: vi.fn(() => ({
    engine: null,
    hasFailed: false,
    tools: { canUndo: false, canRedo: false, zoom: 1 },
    save: async () => undefined,
  })),
}));

describe('PreviewScreen', () => {
  beforeEach(async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('not found', { status: 404 })),
    );
    await i18n.changeLanguage('en');
  });

  it('shows the preview banner for a valid lesson', async () => {
    vi.mocked(usePreviewLesson).mockReturnValue(ready(pack));
    renderPreview();
    expect(screen.getByRole('note')).toHaveTextContent('Preview, nothing is saved');
    expect(await screen.findByRole('heading', { name: 'Which one is B?' })).toBeInTheDocument();
  });

  it('writes no progress while previewing', async () => {
    vi.mocked(usePreviewLesson).mockReturnValue(ready(pack));
    renderPreview();
    await screen.findByRole('heading', { name: 'Which one is B?' });
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(recordEvent).not.toHaveBeenCalled();
    expect(recordCompletion).not.toHaveBeenCalled();
  });

  it('starts at the chosen activity, in the chosen language, without saving the language', async () => {
    const activities = [SAMPLE_ACTIVITIES['tap-choice'], SAMPLE_ACTIVITIES.sequence];
    vi.mocked(usePreviewLesson).mockReturnValue(
      ready(buildLessonPack({ island: 'math', activities }), { startAt: 1, language: 'vi' }),
    );
    renderPreview();
    expect(
      await screen.findByRole('heading', { name: 'Xếp các số theo thứ tự' }),
    ).toBeInTheDocument();
    expect(localStorage.getItem('dreamylearn.language')).toBeNull();
  });

  it('lists validation errors and renders no lesson', () => {
    vi.mocked(usePreviewLesson).mockReturnValue({
      status: 'invalid',
      errors: ['objective: Required'],
    });
    renderPreview();
    expect(screen.getByRole('alert')).toHaveTextContent('objective: Required');
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('shows a coloring picture on the desk, keeps nothing, and closes with back', async () => {
    const close = vi.spyOn(window, 'close').mockReturnValue(undefined);
    const createObjectURL = () => 'blob:x';
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const drawing = buildDrawing({ lines: new Blob(['lines']) });
    vi.mocked(usePreviewLesson).mockReturnValue({
      status: 'coloring',
      receivedAt: 1,
      desk: { corner: ART_CORNER, drawing },
    });
    renderPreview();
    expect(await screen.findByRole('heading', { name: 'Fish' })).toBeInTheDocument();
    expect(vi.mocked(useDrawing).mock.lastCall![3]).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    await vi.waitFor(() => expect(close).toHaveBeenCalled());
  });
});
