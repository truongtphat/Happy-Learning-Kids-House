import 'fake-indexeddb/auto';
import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setActiveChildId } from '../progress/active-child';
import { progressDatabase } from '../progress/db';
import { type LessonProgress, LOCAL_CHILD_ID } from '../progress/progress-types';
import { saveEarnedRewards } from './reward-store';
import { RewardsScreen } from './RewardsScreen';

vi.mock('../access/access-store', () => ({ getAccessState: vi.fn(async () => 'open') }));
let progress: Record<string, LessonProgress> = {};
vi.mock('../progress', () => ({ useLessonProgress: () => ({ ready: true, progress }) }));

const finished = (count: number, bestStars: number): Record<string, LessonProgress> =>
  Object.fromEntries(
    Array.from({ length: count }, (_, index) => [
      `lesson-${index}`,
      {
        childId: LOCAL_CHILD_ID,
        lessonId: `lesson-${index}`,
        bestStars,
        attempts: 1,
        completedAt: '2026-12-22T10:00:00Z',
      },
    ]),
  );

const textsOf = (items: HTMLElement[]) =>
  items.map((item) => [...item.querySelectorAll('p')].map((text) => text.textContent));

function renderRewards() {
  const router = createMemoryRouter([{ path: '/rewards', element: <RewardsScreen /> }], {
    initialEntries: ['/rewards'],
  });
  return render(<RouterProvider router={router} />);
}

beforeEach(async () => {
  await progressDatabase.settings.clear();
  await setActiveChildId(LOCAL_CHILD_ID);
});

describe('RewardsScreen', () => {
  it('shows earned stickers at once and what the others still need', async () => {
    progress = finished(3, 2);
    renderRewards();

    expect(textsOf(await screen.findAllByRole('listitem'))).toEqual([
      ['First lesson', 'Earned'],
      ['Three stars', 'Get 3 stars in one lesson'],
      ['Five lessons', '2 more to go'],
      ['Ten lessons', '7 more to go'],
    ]);
    expect(screen.getByText('Stars so far: 6')).toBeInTheDocument();
  });

  it('keeps a sticker the server gave, also without the progress for it', async () => {
    progress = {};
    await saveEarnedRewards(LOCAL_CHILD_ID, [{ rewardSlug: 'three-stars' }]);
    renderRewards();

    expect(await screen.findAllByText('Earned')).toHaveLength(1);
  });

  it('shows the whole album when everything is earned', async () => {
    progress = finished(10, 3);
    renderRewards();

    expect(await screen.findAllByText('Earned')).toHaveLength(4);
    expect(screen.queryByText(/more to go/)).not.toBeInTheDocument();
  });

  it('invites to the first lesson when there is none yet', async () => {
    progress = {};
    renderRewards();

    expect(
      await screen.findByText('Finish a lesson to earn your first sticker!'),
    ).toBeInTheDocument();
  });
});
