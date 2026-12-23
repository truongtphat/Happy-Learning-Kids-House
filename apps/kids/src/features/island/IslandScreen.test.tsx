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
const { progress } = vi.hoisted(() => {
  const finished = (lessonId: string, bestStars: number) => ({
    childId: 'local-child',
    lessonId,
    bestStars,
    completedAt: '2026-12-01T00:00:00Z',
    attempts: 1,
  });
  return {
    progress: {
      finished,
      current: { 'lang-letters-01': finished('lang-letters-01', 2) } as Record<
        string,
        ReturnType<typeof finished>
      >,
    },
  };
});
vi.mock('../progress', () => ({
  useLessonProgress: () => ({ ready: true, progress: progress.current }),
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

  it('shows one path at a time and stays on the chosen one', async () => {
    const catalog = buildCatalog();
    catalog.islands[0]!.levels.push({
      id: 'viet-l1',
      contentLanguage: 'vi',
      title: { en: 'Letters and marks', vi: 'Chữ cái và dấu thanh' },
      lessons: [
        { lessonId: 'viet-letters-01', version: 1, title: { en: 'a, b, c', vi: 'a, b, c' } },
      ],
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => respondWith(catalog)),
    );
    renderIsland('/island/language');
    const vietnamese = await screen.findByRole('button', { name: 'Tiếng Việt', pressed: false });
    expect(screen.queryByRole('heading', { name: 'Letters and marks' })).toBeNull();

    await userEvent.click(vietnamese);

    expect(screen.getByRole('button', { name: 'Tiếng Việt', pressed: true })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Letters' })).toBeNull();
    expect(
      screen.getByRole('button', { name: '1. a, b, c, 0 of 3 stars. You are here' }),
    ).toBeVisible();
    await waitFor(() =>
      expect(prefetchLessons).toHaveBeenLastCalledWith(
        [expect.objectContaining({ lessonId: 'viet-letters-01' })],
        'vi',
        'en',
      ),
    );
  });

  it('has no switch on an island with one path', async () => {
    renderIsland('/island/language');
    await screen.findByRole('heading', { name: 'Letters' });
    expect(screen.queryByRole('group', { name: 'What do you want to learn?' })).toBeNull();
  });

  it('prefetches from the next lesson', async () => {
    renderIsland('/island/language');
    await screen.findByRole('heading', { name: 'Language' });
    await waitFor(() =>
      expect(prefetchLessons).toHaveBeenCalledWith(
        [expect.objectContaining({ lessonId: 'lang-letters-02' })],
        'en',
        'en',
      ),
    );
  });

  it('starts again at the first lesson when all are finished', async () => {
    const before = progress.current;
    progress.current = { ...before, 'lang-letters-02': progress.finished('lang-letters-02', 3) };
    renderIsland('/island/language');
    expect(
      await screen.findByRole('button', { name: '1. Letters A to E, 2 of 3 stars. You are here' }),
    ).toBeVisible();
    progress.current = before;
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
