import 'fake-indexeddb/auto';
import '../../shared/i18n/i18n';

import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setActiveChildId } from '../progress/active-child';
import { progressDatabase } from '../progress/db';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { saveEarnedRewards } from './reward-store';
import { RewardsScreen } from './RewardsScreen';

vi.mock('../access/access-store', () => ({ getAccessState: vi.fn(async () => 'open') }));
vi.mock('../progress', () => ({
  useLessonProgress: () => ({
    ready: true,
    progress: {
      'lang-letters-01': {
        childId: 'local-child',
        lessonId: 'lang-letters-01',
        bestStars: 2,
        attempts: 1,
      },
    },
  }),
}));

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
  it('showsEarnedAndLockedStickers', async () => {
    await saveEarnedRewards(LOCAL_CHILD_ID, [{ rewardSlug: 'first-lesson' }]);
    renderRewards();

    expect(await screen.findByText('Earned')).toBeInTheDocument();
    expect(screen.getAllByText('Keep playing to earn this one.')).toHaveLength(3);
  });

  it('showsEmptyMessageWithoutRewards', async () => {
    renderRewards();

    expect(
      await screen.findByText('Finish a lesson to earn your first sticker!'),
    ).toBeInTheDocument();
  });

  it('fallsBackToAStarWhenThePictureIsMissing', async () => {
    const { container } = renderRewards();
    const picture = await waitForPicture(container);

    fireEvent.error(picture);

    expect(await screen.findByText('⭐')).toBeInTheDocument();
  });
});

async function waitForPicture(container: HTMLElement): Promise<HTMLImageElement> {
  const picture = await vi.waitFor(() => {
    const image = container.querySelector('img');
    if (!image) throw new Error('no sticker picture yet');
    return image;
  });
  return picture;
}
