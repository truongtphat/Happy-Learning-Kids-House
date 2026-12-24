import '../../shared/i18n/i18n';

import { buildCatalog } from '@dreamylearn/lesson-schema/testing';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation, useParams } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../shared/i18n/i18n';
import { getAccessState } from '../access/access-store';
import { getActivePath } from '../my-path/path-store';
import { WorldMapScreen } from './WorldMapScreen';

vi.mock('../access/access-store', () => ({ getAccessState: vi.fn(async () => 'open') }));
vi.mock('../my-path/path-store', async (original) => ({
  ...(await original<typeof import('../my-path/path-store')>()),
  getActivePath: vi.fn(async () => undefined),
}));
vi.mock('../progress', () => ({
  useLessonProgress: () => ({
    ready: true,
    progress: {
      'lang-letters-01': {
        childId: 'local-child',
        lessonId: 'lang-letters-01',
        bestStars: 2,
        attempts: 1,
        completedAt: '2026-12-21T10:00:00Z',
      },
    },
  }),
}));

function LessonPage() {
  return <p>{`lesson ${useParams().lessonId}${useLocation().search}`}</p>;
}

function renderMap() {
  const router = createMemoryRouter(
    [
      { path: '/map', element: <WorldMapScreen /> },
      { path: '/island/:islandId', element: <p>island page</p> },
      { path: '/lesson/:lessonId', element: <LessonPage /> },
      { path: '/path', element: <p>path page</p> },
      { path: '/draw', element: <p>art corner page</p> },
      { path: '/try', element: <p>sample page</p> },
      { path: '/', element: <p>welcome page</p> },
      { path: '/rewards', element: <p>rewards page</p> },
    ],
    { initialEntries: ['/map'] },
  );
  return render(<RouterProvider router={router} />);
}

function respondWith(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('WorldMapScreen', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => respondWith(200, buildCatalog())),
    );
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    await i18n.changeLanguage('en');
  });

  it('lists the islands in catalog order', async () => {
    renderMap();
    const list = await screen.findByRole('list');
    const names = within(list)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'));
    expect(names).toEqual([
      'Language, 2 stars',
      'Math, 0 stars',
      'Science, Coming soon!',
      'Logic, Coming soon!',
      'Stories, Coming soon!',
      'Art',
    ]);
  });

  it('opens the Art corner from its raft', async () => {
    renderMap();
    await userEvent.click(await screen.findByRole('button', { name: 'Art' }));
    expect(await screen.findByText('art corner page')).toBeInTheDocument();
  });

  it('has no raft for a visitor without an account', async () => {
    vi.mocked(getAccessState).mockResolvedValueOnce('demo');
    renderMap();
    expect(screen.queryByRole('button', { name: 'Art' })).not.toBeInTheDocument();
    expect(await screen.findByText('sample page')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Art' })).not.toBeInTheDocument();
  });

  it('shows stars from local progress', async () => {
    renderMap();
    expect(await screen.findByRole('button', { name: 'Language, 2 stars' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Math, 0 stars' })).toBeInTheDocument();
  });

  it('tells kindly that an island is not open yet, until the next tap or Escape', async () => {
    renderMap();
    const message = 'Nunu is still building this island!';
    const science = await screen.findByRole('button', { name: 'Science, Coming soon!' });
    expect(screen.queryByText(message)).not.toBeInTheDocument();

    await userEvent.click(science);
    expect(screen.getByRole('status')).toHaveTextContent(message);
    await userEvent.click(screen.getByRole('heading', { name: 'Your world' }));
    expect(screen.queryByText(message)).not.toBeInTheDocument();

    await userEvent.click(science);
    await userEvent.click(screen.getByRole('button', { name: 'Logic, Coming soon!' }));
    expect(screen.getByRole('status')).toHaveTextContent(message);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByText(message)).not.toBeInTheDocument();
  });

  it('offers the next lesson in the bar', async () => {
    renderMap();
    expect(await screen.findByText('Next · Language')).toBeInTheDocument();
    expect(screen.getByText('Letters F to J')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(await screen.findByText('lesson lang-letters-02')).toBeInTheDocument();
  });

  describe('with a path from an adult', () => {
    const givePath = (...lessonIds: string[]) =>
      vi.mocked(getActivePath).mockResolvedValue({ title: 'Weekend', lessonIds });

    afterEach(() => {
      vi.mocked(getActivePath).mockResolvedValue(undefined);
    });

    it('offers the path before the islands', async () => {
      givePath('lang-letters-01', 'math-count-01');
      renderMap();
      expect(await screen.findByText('Next · My path')).toBeInTheDocument();
      expect(screen.getByText('Count to 5')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Play' }));
      expect(await screen.findByText('lesson math-count-01?from=path')).toBeInTheDocument();
    });

    it('opens the path at the boat', async () => {
      givePath('lang-letters-01', 'math-count-01');
      renderMap();
      await userEvent.click(await screen.findByRole('button', { name: 'My path, 2 stars' }));
      expect(await screen.findByText('path page')).toBeInTheDocument();
    });

    it('offers the islands again when the path is finished', async () => {
      givePath('lang-letters-01');
      renderMap();
      expect(await screen.findByText('Next · Language')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'My path, 2 stars' })).toBeInTheDocument();
    });

    it('has no boat to tap when none of the lessons exist any more', async () => {
      givePath('gone');
      renderMap();
      expect(await screen.findByText('Next · Language')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^My path/ })).toBeNull();
    });
  });

  it('goes back to the welcome screen', async () => {
    renderMap();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByText('welcome page')).toBeInTheDocument();
  });

  it('opens an island', async () => {
    renderMap();
    await userEvent.click(await screen.findByRole('button', { name: 'Language, 2 stars' }));
    expect(await screen.findByText('island page')).toBeInTheDocument();
  });

  it('offers a retry when the catalog fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(respondWith(500, {}))
        .mockResolvedValueOnce(respondWith(200, buildCatalog())),
    );
    renderMap();
    expect(
      await screen.findByText("We couldn't open the map. Let's try again."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Language, 2 stars' })).toBeInTheDocument();
  });

  it('has a stickers button with all stars', async () => {
    renderMap();
    await userEvent.click(await screen.findByRole('button', { name: 'Stickers, 2 stars' }));
    expect(await screen.findByText('rewards page')).toBeInTheDocument();
  });

  it('speaks Vietnamese', async () => {
    await i18n.changeLanguage('vi');
    renderMap();
    expect(await screen.findByRole('button', { name: 'Ngôn ngữ, 2 ngôi sao' })).toBeInTheDocument();
  });
});
