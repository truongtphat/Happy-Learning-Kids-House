import '../../../shared/i18n/i18n';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getLessonRecord, type LessonRecordRow } from './lesson-record-api';
import { LessonRecord } from './LessonRecord';

vi.mock('./lesson-record-api', () => ({ getLessonRecord: vi.fn() }));

const TITLES = new Map(Array.from({ length: 7 }, (_, index) => [`l${index}`, `Lesson ${index}`]));

function row(index: number, change: Partial<LessonRecordRow> = {}): LessonRecordRow {
  return {
    lessonId: `l${index}`,
    visits: 1,
    seconds: 260,
    questions: 10,
    firstTryCorrect: 8,
    bestStars: 2,
    completedAt: '2026-12-20T08:00:00Z',
    lastPlayedAt: '2026-12-20T08:00:00Z',
    ...change,
  };
}

function show(rows: LessonRecordRow[]) {
  vi.mocked(getLessonRecord).mockResolvedValue({ ok: true, data: rows } as never);
  render(<LessonRecord childId="mia" titles={TITLES} />);
}

const items = async () => within(await screen.findByRole('list')).getAllByRole('listitem');

beforeEach(() => vi.mocked(getLessonRecord).mockReset());

describe('LessonRecord', () => {
  it('tells minutes, stars and first tries of a finished lesson', async () => {
    show([row(1)]);
    const [first] = await items();
    expect(first).toHaveTextContent('Lesson 1');
    expect(first).toHaveTextContent('4 min');
    expect(first).toHaveTextContent('8 of 10 right the first time');
    expect(first).toHaveTextContent('2 of 3 stars');
  });

  it('shows the five played last, and all when asked', async () => {
    show([6, 5, 4, 3, 2, 1].map((index) => row(index)));
    expect((await items()).map((each) => each.firstChild?.textContent)).toEqual(
      [6, 5, 4, 3, 2].map((index) => `Lesson ${index}`),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show all' }));
    expect(await items()).toHaveLength(6);
    await userEvent.click(screen.getByRole('button', { name: 'Show fewer' }));
    expect(await items()).toHaveLength(5);
  });

  it('says it when a lesson is not finished, its time is unknown or very short', async () => {
    show([
      row(1, { completedAt: null, bestStars: 0, questions: 0, seconds: null }),
      row(2, { seconds: 12 }),
      row(3, { seconds: 0 }),
    ]);
    const [unfinished, short, shortest] = await items();
    expect(unfinished).toHaveTextContent(/^Lesson 1–Not finished yet$/);
    expect(short).toHaveTextContent('1 min');
    expect(shortest).toHaveTextContent('1 min');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('leaves out a lesson that is no longer published', async () => {
    show([row(99)]);
    expect(await screen.findByText('Lessons will show up here.')).toBeInTheDocument();
  });

  it('can try again after an error', async () => {
    vi.mocked(getLessonRecord).mockResolvedValueOnce({ ok: false, errorKey: 'x' } as never);
    show([row(1)]);
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await items()).toHaveLength(1);
  });
});
