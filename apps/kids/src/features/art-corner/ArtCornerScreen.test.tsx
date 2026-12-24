import '../../shared/i18n/i18n';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadArtCorner } from '../packs';
import { ArtCornerScreen } from './ArtCornerScreen';
import { listDrawings, throwAway } from './drawings/drawings-store';
import { ART_CORNER, buildDrawing } from './testing';

vi.mock('../access', () => ({
  useAccessGuard: () => 'open',
  getAccessState: vi.fn(async () => 'open'),
}));
vi.mock('../time-limit', () => ({
  useTimeUpRedirect: vi.fn(),
  isTimeUpNow: vi.fn(async () => false),
}));
vi.mock('../packs', async (original) => ({
  ...(await original<typeof import('../packs')>()),
  loadArtCorner: vi.fn(),
  prefetchPictures: vi.fn(async () => undefined),
}));
vi.mock('../progress/active-child', () => ({ getActiveChildId: async () => 'mia' }));
vi.mock('./drawings/drawings-store', () => ({
  MAX_DRAWINGS: 30,
  listDrawings: vi.fn(),
  throwAway: vi.fn(async () => undefined),
}));

function open() {
  const router = createMemoryRouter(
    [
      { path: '/draw', element: <ArtCornerScreen /> },
      { path: '/draw/new/:pictureId/:drawingId', element: <p>new drawing</p> },
      { path: '/draw/:drawingId', element: <p>started drawing</p> },
    ],
    { initialEntries: ['/draw'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

const mine = async () => within(await screen.findByRole('region', { name: 'My drawings' }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal(
    'URL',
    Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: vi.fn() }),
  );
  vi.mocked(loadArtCorner).mockResolvedValue(ART_CORNER);
  vi.mocked(listDrawings).mockResolvedValue([]);
});

describe('ArtCornerScreen', () => {
  it('shows the blank page first, then the pictures', async () => {
    const router = open();
    const list = await screen.findByRole('list');
    const names = within(list)
      .getAllByRole('button')
      .map((each) => each.textContent.trim());
    expect(names).toEqual(['Blank page', 'Fish', 'Dino']);
    expect(screen.getByText('Your drawings will wait for you here.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Fish' }));
    expect(router.state.location.pathname).toMatch(/^\/draw\/new\/fish\/[0-9a-f-]{36}$/);
  });

  it('goes on with a drawing, also when its picture is gone', async () => {
    vi.mocked(listDrawings).mockResolvedValue([
      buildDrawing({ id: 'd2', pictureId: 'gone', name: { en: 'Old cat', vi: 'Mèo' } }),
      buildDrawing(),
    ]);
    const router = open();
    const names = (await mine()).getAllByRole('button', { name: /Keep coloring/ });
    expect(names.map((each) => each.textContent)).toEqual([
      'Old cat Keep coloring',
      'Fish Keep coloring',
    ]);
    await userEvent.click(names[0]!);
    expect(router.state.location.pathname).toBe('/draw/d2');
  });

  it('asks before throwing away', async () => {
    vi.mocked(listDrawings).mockResolvedValue([buildDrawing()]);
    open();
    await userEvent.click((await mine()).getByRole('button', { name: 'Throw away: Fish' }));
    expect(screen.getByRole('button', { name: 'Keep it' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(throwAway).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Throw away: Fish' })).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Throw away: Fish' }));
    await userEvent.click(screen.getByRole('button', { name: 'Throw away' }));
    expect(throwAway).toHaveBeenCalledExactlyOnceWith('drawing-1');
    expect(await screen.findByText('Your drawings will wait for you here.')).toBeInTheDocument();
  });

  it('starts nothing new with a full folder, but goes on with the rest', async () => {
    vi.mocked(listDrawings).mockResolvedValue(
      Array.from({ length: 30 }, (_, index) => buildDrawing({ id: `d${index}` })),
    );
    const router = open();
    await userEvent.click(await screen.findByRole('button', { name: 'Blank page' }));
    expect(screen.getByText(/Your folder is full/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/draw');
    await userEvent.click((await mine()).getAllByRole('button', { name: /Keep coloring/ })[3]!);
    expect(router.state.location.pathname).toBe('/draw/d3');
  });

  it('can try again when the pictures did not load', async () => {
    vi.mocked(loadArtCorner).mockRejectedValueOnce(new Error('offline'));
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Dino' })).toBeInTheDocument());
  });
});
