import '../../shared/i18n/i18n';

import { buildCatalog } from '@dreamylearn/lesson-schema/testing';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../shared/i18n/i18n';
import { IslandScreen } from './IslandScreen';
import { prefetchLessons } from './prefetch-next';

vi.mock('../access/access-store', () => ({ getAccessState: vi.fn(async () => 'open') }));
vi.mock('../progress', () => ({
  useLessonProgress: () => ({
    ready: true,
    progress: {
      'lang-letters-01': {
        childId: 'local-child',
        lessonId: 'lang-letters-01',
        bestStars: 2,
        completedAt: '2026-12-01T00:00:00Z',
        attempts: 1,
      },
    },
  }),
}));

vi.mock('./prefetch-next', async (original) => ({
  ...(await original<typeof import('./prefetch-next')>()),
  prefetchLessons: vi.fn(async () => undefined),
}));

function renderIsland(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/island/:islandId', element: <IslandScreen /> },
      { path: '/lesson/:lessonId', element: <p>lesson page</p> },
      { path: '/map', element: <p>map page</p> },
    ],
    { initialEntries: [path] },
  );
  return render(<RouterProvider router={router} />);
}

function respondWith(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('IslandScreen', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => respondWith(buildCatalog())),
    );
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('shows levels and lessons', async () => {
    renderIsland('/island/language');
    expect(await screen.findByRole('heading', { name: 'Language' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Letters' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '1. Letters A to E, 2 of 3 stars' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^2\. Letters F to J, 0 of 3 stars/ }),
    ).toBeInTheDocument();
  });

  it('says you are here on the next lesson only', async () => {
    renderIsland('/island/language');
    expect(
      await screen.findByRole('button', { name: '2. Letters F to J, 0 of 3 stars. You are here' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /You are here/ })).toHaveLength(1);
  });

  it('opens any lesson, also one that is not next', async () => {
    renderIsland('/island/language');
    await userEvent.click(
      await screen.findByRole('button', { name: '1. Letters A to E, 2 of 3 stars' }),
    );
    expect(await screen.findByText('lesson page')).toBeVisible();
  });

  it('play opens the next lesson', async () => {
    renderIsland('/island/language');
    await userEvent.click(await screen.findByRole('button', { name: 'Play' }));
    expect(await screen.findByText('lesson page')).toBeVisible();
  });

  it('prefetches from the next lesson', async () => {
    renderIsland('/island/language');
    await screen.findByRole('heading', { name: 'Language' });
    await waitFor(() =>
      expect(prefetchLessons).toHaveBeenCalledWith(
        [expect.objectContaining({ lessonId: 'lang-letters-02' })],
        'language',
        'en',
      ),
    );
  });

  it('coming soon islands send you back', async () => {
    renderIsland('/island/science');
    expect(await screen.findByText("Let's go back and pick an island.")).toBeInTheDocument();
  });

  it('unknown islands are not a dead end', async () => {
    renderIsland('/island/nope');
    await userEvent.click(await screen.findByRole('button', { name: 'Back to the map' }));
    expect(await screen.findByText('map page')).toBeInTheDocument();
  });
});
