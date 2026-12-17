import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../shared/i18n/i18n';
import { recordCompletion, recordEvent } from '../progress';
import { PreviewScreen } from './PreviewScreen';
import { usePreviewLesson } from './use-preview-lesson';

vi.mock('./use-preview-lesson', () => ({ usePreviewLesson: vi.fn() }));
vi.mock('../progress', () => ({
  recordEvent: vi.fn(async () => ({})),
  recordCompletion: vi.fn(async () => ({})),
}));

const pack = buildLessonPack({
  lessonId: 'lang-letters-01',
  activities: [SAMPLE_ACTIVITIES['tap-choice']],
});

function renderPreview() {
  const router = createMemoryRouter([{ path: '/preview', element: <PreviewScreen /> }], {
    initialEntries: ['/preview'],
  });
  render(<RouterProvider router={router} />);
}

describe('PreviewScreen', () => {
  beforeEach(async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('not found', { status: 404 })),
    );
    await i18n.changeLanguage('en');
  });

  it('shows the preview banner for a valid lesson', async () => {
    vi.mocked(usePreviewLesson).mockReturnValue({ status: 'ready', pack });
    renderPreview();
    expect(screen.getByRole('note')).toHaveTextContent('Preview, nothing is saved');
    expect(await screen.findByRole('heading', { name: 'Which one is B?' })).toBeInTheDocument();
  });

  it('writes no progress while previewing', async () => {
    vi.mocked(usePreviewLesson).mockReturnValue({ status: 'ready', pack });
    renderPreview();
    await screen.findByRole('heading', { name: 'Which one is B?' });
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(recordEvent).not.toHaveBeenCalled();
    expect(recordCompletion).not.toHaveBeenCalled();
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
});
