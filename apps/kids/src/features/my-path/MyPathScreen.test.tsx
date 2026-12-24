import { buildCatalog } from '@dreamylearn/lesson-schema/testing';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../shared/i18n/i18n';
import { prefetchLessons } from '../island/prefetch-next';
import { MyPathScreen } from './MyPathScreen';
import { getActivePath } from './path-store';

const { progress } = vi.hoisted(() => ({
  progress: { current: {} as Record<string, { bestStars: number; completedAt: string }> },
}));
const finished = (bestStars: number) => ({ bestStars, completedAt: '2026-12-20T10:00:00Z' });

vi.mock('../access/access-store', () => ({ getAccessState: vi.fn(async () => 'open') }));
vi.mock('../progress', () => ({
  useLessonProgress: () => ({ ready: true, progress: progress.current }),
}));
vi.mock('../island/prefetch-next', () => ({
  prefetchLessons: vi.fn(async () => undefined),
  prefetchScenes: vi.fn(async () => undefined),
}));
vi.mock('./path-store', async (original) => ({
  ...(await original<typeof import('./path-store')>()),
  getActivePath: vi.fn(),
}));

function LessonPage() {
  const { pathname, search } = useLocation();
  return <p>{`${pathname}${search}`}</p>;
}

function renderPath() {
  const router = createMemoryRouter(
    [
      { path: '/path', element: <MyPathScreen /> },
      { path: '/map', element: <p>map page</p> },
      { path: '/lesson/:lessonId', element: <LessonPage /> },
    ],
    { initialEntries: ['/path'] },
  );
  render(<RouterProvider router={router} />);
}

describe('MyPathScreen', () => {
  beforeEach(() => {
    progress.current = { 'math-count-01': finished(2) };
    vi.mocked(getActivePath).mockResolvedValue({
      title: 'Cuối tuần',
      lessonIds: ['math-count-01', 'lang-letters-02', 'lang-letters-01'],
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(buildCatalog())),
    );
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('shows the lessons in the order of the adult and where the child is', async () => {
    renderPath();
    expect(await screen.findByRole('heading', { name: 'Cuối tuần' })).toBeVisible();
    expect(screen.getByRole('heading', { level: 1, name: 'My path' })).toBeVisible();
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toHaveLength(3);
    expect(screen.getByRole('button', { name: '1. Count to 5, 2 of 3 stars' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: '2. Letters F to J, 0 of 3 stars. You are here' }),
    ).toBeVisible();
  });

  it('plays the next lesson inside the path', async () => {
    renderPath();
    await userEvent.click(await screen.findByRole('button', { name: 'Play' }));
    expect(await screen.findByText('/lesson/lang-letters-02?from=path')).toBeVisible();
  });

  it('downloads the next two lessons ahead, each in the language it teaches', async () => {
    const catalog = buildCatalog();
    catalog.islands[0]!.levels[0]!.contentLanguage = 'vi';
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(catalog)),
    );
    progress.current = {};
    renderPath();
    await waitFor(() => expect(prefetchLessons).toHaveBeenCalledTimes(2));
    expect(vi.mocked(prefetchLessons).mock.calls).toEqual([
      [[expect.objectContaining({ lessonId: 'math-count-01' })], 'en', 'en'],
      [[expect.objectContaining({ lessonId: 'lang-letters-02' })], 'vi', 'en'],
    ]);
  });

  it('shows the other lessons when one is in a language this app does not know', async () => {
    const catalog = buildCatalog();
    Object.assign(catalog.islands[0]!.levels[0]!, { contentLanguage: 'fr' });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(catalog)),
    );
    renderPath();
    expect(await screen.findByRole('button', { name: /^1\. Count to 5/ })).toBeVisible();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('says so kindly when every lesson is finished, and each can be played again', async () => {
    progress.current = {
      'math-count-01': finished(2),
      'lang-letters-01': finished(3),
      'lang-letters-02': finished(3),
    };
    renderPath();
    expect(await screen.findByText('You finished every lesson here!')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Play' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: '1. Count to 5, 2 of 3 stars' }));
    expect(await screen.findByText('/lesson/math-count-01?from=path')).toBeVisible();
  });

  it.each([
    ['no path', undefined],
    ['only unknown lessons', { title: 'Old', lessonIds: ['gone'] }],
  ])('goes to the map with %s', async (_case, path) => {
    vi.mocked(getActivePath).mockResolvedValue(path);
    renderPath();
    expect(await screen.findByText('map page')).toBeVisible();
  });

  it('goes to the map when storage fails', async () => {
    vi.mocked(getActivePath).mockRejectedValue(new Error('blocked'));
    renderPath();
    expect(await screen.findByText('map page')).toBeVisible();
  });

  it('speaks Vietnamese', async () => {
    await i18n.changeLanguage('vi');
    renderPath();
    expect(await screen.findByRole('heading', { name: 'Hành trình của con' })).toBeVisible();
    expect(await screen.findByRole('button', { name: /^1\. Đếm đến 5/ })).toBeVisible();
  });
});
