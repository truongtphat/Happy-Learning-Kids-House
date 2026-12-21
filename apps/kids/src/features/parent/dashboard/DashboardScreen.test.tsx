import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ChildProfile } from '../children-api';
import { DashboardScreen } from './DashboardScreen';
import { getChildSummary } from './summary-api';

vi.mock('./summary-api', () => ({ getChildSummary: vi.fn() }));
vi.mock('../../packs', () => ({
  useCatalog: () => ({
    status: 'ready',
    value: {
      islands: [
        {
          id: 'math',
          status: 'live',
          levels: [
            {
              id: 'l1',
              title: { en: 'Counting', vi: 'Đếm' },
              lessons: [
                {
                  lessonId: 'lesson-count-to-5',
                  version: 1,
                  title: { en: 'Count to 5', vi: 'Đếm đến 5' },
                },
              ],
            },
          ],
        },
      ],
    },
  }),
}));

const CHILD = { id: 'child-1', nickname: 'Mia' } as ChildProfile;

const FULL_SUMMARY = {
  totals: { lessonsCompleted: 12, stars: 30, attempts: 41 },
  playDays: [{ date: '2026-12-20', seconds: 600 }],
  skills: [{ framework: 'MATH', code: 'A1', lessonsCompleted: 1, lessonsTotal: 2 }],
  recent: [{ lessonId: 'lesson-count-to-5', stars: 3, completedAt: '2026-12-20T08:00:00Z' }],
};

const EMPTY_SUMMARY = {
  totals: { lessonsCompleted: 0, stars: 0, attempts: 0 },
  playDays: [],
  skills: [],
  recent: [],
};

const mockedGetChildSummary = vi.mocked(getChildSummary);

describe('DashboardScreen', () => {
  beforeEach(() => {
    mockedGetChildSummary.mockReset();
  });

  it('showsTotalsSkillsAndRecent', async () => {
    mockedGetChildSummary.mockResolvedValue({ ok: true, data: FULL_SUMMARY } as never);
    render(<DashboardScreen child={CHILD} />);

    expect(await screen.findByText('12')).toBeInTheDocument();
    expect(screen.getByText('30')).toBeInTheDocument();
    expect(screen.getByText('41')).toBeInTheDocument();
    expect(screen.getByText('1 of 2 lessons')).toBeInTheDocument();
    expect(screen.getByText('Count to 5')).toBeInTheDocument();
  });

  it('describesKnownSkillCodesAndFallsBackToTheCode', async () => {
    mockedGetChildSummary.mockResolvedValue({
      ok: true,
      data: {
        ...FULL_SUMMARY,
        skills: [
          {
            framework: 'cambridge-yle',
            code: 'YLE-STA-ALPHABET',
            lessonsCompleted: 1,
            lessonsTotal: 2,
          },
          { framework: 'MATH', code: 'A1', lessonsCompleted: 0, lessonsTotal: 1 },
        ],
      },
    } as never);
    render(<DashboardScreen child={CHILD} />);

    expect(
      await screen.findByText('Understand and write the letters of the alphabet'),
    ).toBeInTheDocument();
    expect(screen.getByText('A1')).toBeInTheDocument();
  });

  it('showsErrorAndRetries', async () => {
    mockedGetChildSummary
      .mockResolvedValueOnce({ ok: false, status: 500, errorKey: 'error' } as never)
      .mockResolvedValueOnce({ ok: true, data: EMPTY_SUMMARY } as never);
    render(<DashboardScreen child={CHILD} />);

    expect(
      await screen.findByText("We couldn't load the progress. Please try again."),
    ).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No lessons finished yet.')).toBeInTheDocument();
    expect(mockedGetChildSummary).toHaveBeenCalledTimes(2);
  });

  it('showsEmptyStates', async () => {
    mockedGetChildSummary.mockResolvedValue({ ok: true, data: EMPTY_SUMMARY } as never);
    render(<DashboardScreen child={CHILD} />);

    expect(
      await screen.findByText('Skills show up here after the first lessons.'),
    ).toBeInTheDocument();
    expect(screen.getByText('No lessons finished yet.')).toBeInTheDocument();
  });
});
