import {
  buildCatalog,
  buildLessonPack,
  SAMPLE_ACTIVITIES,
} from '@dreamylearn/lesson-schema/testing';
import { buildScene } from '@dreamylearn/lesson-schema/testing/scene';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../shared/i18n/i18n';
import { getAccessState } from '../access/access-store';
import { getActivePath } from '../my-path/path-store';
import { recordCompletion, recordEvent } from '../progress';
import { LessonPlayerScreen } from './LessonPlayerScreen';

vi.mock('../access/access-store', () => ({ getAccessState: vi.fn(async () => 'open') }));
vi.mock('../my-path/path-store', () => ({ getActivePath: vi.fn(async () => undefined) }));
vi.mock('../progress', () => ({
  getAllLessonProgress: vi.fn(async () => []),
  recordEvent: vi.fn(async () => ({})),
  recordCompletion: vi.fn(async () => ({})),
}));

const lessonPack = buildLessonPack({
  lessonId: 'lang-letters-01',
  activities: [
    SAMPLE_ACTIVITIES['tap-choice'],
    { ...SAMPLE_ACTIVITIES['count-objects'], hint: { en: 'Count slowly' } },
  ],
});

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderPlayer(lessonPath = '/lesson/lang-letters-01') {
  const router = createMemoryRouter(
    [
      { path: '/lesson/:lessonId', element: <LessonPlayerScreen /> },
      { path: '/island/:islandId', element: <p>island page</p> },
      { path: '/path', element: <p>path page</p> },
      { path: '/map', element: <p>map page</p> },
      { path: '/try', element: <p>try page</p> },
      { path: '/waiting', element: <p>waiting page</p> },
    ],
    { initialEntries: [lessonPath] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

async function playToTheEnd() {
  await screen.findByRole('heading', { name: 'Which one is B?' });
  await userEvent.click(screen.getByRole('button', { name: 'B' }));
  await userEvent.click(screen.getByRole('button', { name: 'Check' }));
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await userEvent.click(screen.getByRole('button', { name: '3' }));
  await userEvent.click(screen.getByRole('button', { name: 'Check' }));
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
}

describe('LessonPlayerScreen', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/packs/catalog.json') return jsonResponse(buildCatalog());
        if (url === '/packs/lang-letters-01/v1/lesson.json') return jsonResponse(lessonPack);
        return new Response('not found', { status: 404 });
      }),
    );
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('loads the lesson', async () => {
    renderPlayer();
    expect(screen.getByRole('status')).toHaveTextContent('Getting your lesson ready…');
    expect(await screen.findByRole('heading', { name: 'Which one is B?' })).toBeInTheDocument();
    expect(screen.getByText('1 of 2')).toBeInTheDocument();
  });

  it('unknown lesson shows a calm way back', async () => {
    renderPlayer('/lesson/nope');
    expect(
      await screen.findByText("We couldn't open this lesson. Let's go back to the map."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back to the map' }));
    expect(screen.getByText('map page')).toBeInTheDocument();
  });

  it('a demo lesson saves nothing and returns to the demo page', async () => {
    vi.mocked(getAccessState).mockResolvedValueOnce('demo');
    renderPlayer();
    await screen.findByRole('heading', { name: 'Which one is B?' });
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: '3' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    const back = await screen.findByRole('button', { name: 'Back to the island' });
    expect(screen.queryByRole('button', { name: 'Next lesson' })).toBeNull();
    await userEvent.click(back);

    expect(await screen.findByText('try page')).toBeInTheDocument();
    expect(recordEvent).not.toHaveBeenCalled();
    expect(recordCompletion).not.toHaveBeenCalled();
  });

  it('other lessons need an account', async () => {
    vi.mocked(getAccessState).mockResolvedValueOnce('demo');
    renderPlayer('/lesson/lang-letters-02');
    expect(await screen.findByText('try page')).toBeInTheDocument();
  });

  it('a lesson never starts after the pass has ended', async () => {
    vi.mocked(getAccessState).mockResolvedValueOnce('closed');
    renderPlayer();
    expect(await screen.findByText('waiting page')).toBeInTheDocument();
    expect(recordEvent).not.toHaveBeenCalled();
  });

  it('check waits for an answer', async () => {
    renderPlayer();
    await screen.findByRole('heading', { name: 'Which one is B?' });
    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(screen.getByRole('button', { name: 'Check' })).toBeEnabled();
  });

  it('kind retry, then next', async () => {
    renderPlayer();
    await screen.findByRole('heading', { name: 'Which one is B?' });
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Try again');
    // The same wrong answer can't be checked twice; Check returns with a new answer.
    expect(screen.queryByRole('button', { name: 'Check' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Great job!');
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  });

  it('hint after the second wrong try', async () => {
    renderPlayer();
    await screen.findByRole('heading', { name: 'Which one is B?' });
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: '2' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(screen.getByRole('button', { name: '4' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByText(/Count slowly/)).toBeInTheDocument();
  });

  it('finishes with stars and saves progress', async () => {
    renderPlayer();
    await screen.findByRole('heading', { name: 'Which one is B?' });
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: '3' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('You did it!')).toBeInTheDocument();
    expect(screen.getByText('3 of 3 stars')).toBeInTheDocument();
    expect(recordCompletion).toHaveBeenCalledWith({
      lessonId: 'lang-letters-01',
      lessonVersion: 1,
      stars: 3,
      seconds: expect.any(Number),
    });
    expect(recordEvent).toHaveBeenCalled();
  });

  it('Back asks first, then leaves to the island', async () => {
    renderPlayer();
    await screen.findByRole('heading', { name: 'Which one is B?' });
    const back = screen.getByRole('button', { name: 'Back' });
    await userEvent.click(back);
    await userEvent.click(screen.getByRole('button', { name: 'Keep playing' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(back).toHaveFocus();
    await userEvent.click(back);
    await userEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(screen.getByText('island page')).toBeInTheDocument();
    expect(recordCompletion).not.toHaveBeenCalled();
  });

  it('the next lesson checks access again', async () => {
    renderPlayer();
    await screen.findByRole('heading', { name: 'Which one is B?' });
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: '3' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    vi.mocked(getAccessState).mockResolvedValueOnce('closed');
    await userEvent.click(await screen.findByRole('button', { name: 'Next lesson' }));
    expect(await screen.findByText('waiting page')).toBeInTheDocument();
  });

  it('goes back to the island', async () => {
    renderPlayer();
    await screen.findByRole('heading', { name: 'Which one is B?' });
    await userEvent.click(screen.getByRole('button', { name: 'B' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: '3' }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Back to the island' }));
    expect(screen.getByText('island page')).toBeInTheDocument();
  });

  describe('from the path of an adult', () => {
    const fromPath = '/lesson/lang-letters-01?from=path';

    it('goes on with the next lesson of the path, also on another island', async () => {
      vi.mocked(getActivePath).mockResolvedValueOnce({
        title: 'Weekend',
        lessonIds: ['lang-letters-01', 'math-count-01', 'lang-letters-02'],
      });
      const router = renderPlayer(fromPath);
      await playToTheEnd();
      await userEvent.click(await screen.findByRole('button', { name: 'Next lesson' }));
      expect(router.state.location).toMatchObject({
        pathname: '/lesson/math-count-01',
        search: '?from=path',
      });
    });

    it('never leaves the path after its last lesson', async () => {
      vi.mocked(getActivePath).mockResolvedValueOnce({
        title: 'Weekend',
        lessonIds: ['lang-letters-01'],
      });
      renderPlayer(fromPath);
      await playToTheEnd();
      const back = await screen.findByRole('button', { name: 'Back to my path' });
      expect(screen.queryByRole('button', { name: 'Next lesson' })).toBeNull();
      await userEvent.click(back);
      expect(screen.getByText('path page')).toBeInTheDocument();
    });

    it('can be finished when the path was just taken away', async () => {
      renderPlayer(fromPath);
      await playToTheEnd();
      expect(await screen.findByText('You did it!')).toBeInTheDocument();
      expect(recordCompletion).toHaveBeenCalledOnce();
    });

    it('Back leaves to the path', async () => {
      renderPlayer(fromPath);
      await screen.findByRole('heading', { name: 'Which one is B?' });
      await userEvent.click(screen.getByRole('button', { name: 'Back' }));
      await userEvent.click(screen.getByRole('button', { name: 'Leave' }));
      expect(screen.getByText('path page')).toBeInTheDocument();
    });
  });

  describe('with a scene', () => {
    const FOREST = '/packs/scenes/forest/v1';

    function serve(sceneFile: () => Response) {
      const catalog = buildCatalog();
      catalog.islands[0]!.scene = { sceneId: 'forest', version: 1 };
      vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL) => {
          const url = String(input);
          if (url === '/packs/catalog.json') return jsonResponse(catalog);
          if (url === '/packs/lang-letters-01/v1/lesson.json') return jsonResponse(lessonPack);
          if (url === `${FOREST}/scene.json`) return sceneFile();
          return new Response('not found', { status: 404 });
        }),
      );
    }
    const background = () => document.querySelector(`img[src="${FOREST}/background.webp"]`);

    it('shows it around the lesson and cheers until Next', async () => {
      serve(() => jsonResponse(buildScene()));
      renderPlayer();
      await screen.findByRole('heading', { name: 'Which one is B?' });
      await waitFor(() => expect(background()).not.toBeNull());
      expect(screen.getByRole('img', { name: 'Nunu' })).toBeInTheDocument();
      expect(document.querySelector('[data-cheer]')).toBeNull();
      await userEvent.click(screen.getByRole('button', { name: 'B' }));
      await userEvent.click(screen.getByRole('button', { name: 'Check' }));
      await waitFor(() => expect(document.querySelector('[data-cheer]')).not.toBeNull());
      expect(await screen.findByRole('img', { name: 'Nunu is happy' })).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(document.querySelector('[data-cheer]')).toBeNull();
    });

    it('plays the plain lesson when the scene cannot be loaded', async () => {
      serve(() => new Response('', { status: 404 }));
      renderPlayer();
      await waitFor(() => expect(fetch).toHaveBeenCalledWith(`${FOREST}/scene.json`));
      await waitFor(() => expect(document.querySelector('[data-lesson-card]')).toBeNull());
      await playToTheEnd();
      expect(await screen.findByText('You did it!')).toBeInTheDocument();
    });
  });

  it('asks in the language of the lesson, with buttons in the language of the child', async () => {
    await i18n.changeLanguage('vi');
    renderPlayer();
    expect(await screen.findByRole('heading', { name: 'Which one is B?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kiểm tra' })).toBeInTheDocument();
  });
});
