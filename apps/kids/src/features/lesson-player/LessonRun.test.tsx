import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../shared/i18n/i18n';
import { recordCompletion, recordEvent } from '../progress';
import { LessonRun } from './LessonRun';

vi.mock('../progress', () => ({
  recordEvent: vi.fn(async () => ({})),
  recordCompletion: vi.fn(async () => ({})),
}));

const pack = buildLessonPack({
  lessonId: 'lang-letters-01',
  activities: [SAMPLE_ACTIVITIES['tap-choice']],
});
const lessonRef = { lessonId: 'lang-letters-01', version: 1, title: pack.objective };

function renderRun(persistProgress?: boolean) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <LessonRun
            lessonRef={lessonRef}
            pack={pack}
            onExit={() => undefined}
            persistProgress={persistProgress}
          />
        ),
      },
    ],
    { initialEntries: ['/'] },
  );
  render(<RouterProvider router={router} />);
}

async function answerAndCheck() {
  await screen.findByRole('heading', { name: 'Which one is B?' });
  await userEvent.click(screen.getByRole('button', { name: 'B' }));
  await userEvent.click(screen.getByRole('button', { name: 'Check' }));
}

describe('LessonRun progress recording', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('not found', { status: 404 })),
    );
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('records start and answers by default', async () => {
    renderRun();
    await answerAndCheck();
    expect(recordEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'started' }));
    expect(recordEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'answered' }));
  });

  it('writes no progress when persistProgress is false', async () => {
    renderRun(false);
    await answerAndCheck();
    expect(recordEvent).not.toHaveBeenCalled();
    expect(recordCompletion).not.toHaveBeenCalled();
  });
});
