import { buildCatalog } from '@dreamylearn/lesson-schema/testing';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ChildProfile } from '../children-api';
import { deletePath, givePath, type LearningPath, listPaths } from './paths-api';
import { PathsScreen } from './PathsScreen';

vi.mock('./paths-api', () => ({
  listPaths: vi.fn(),
  givePath: vi.fn(),
  deletePath: vi.fn(),
  savePathInput: vi.fn(),
}));

const CHILDREN = [
  { id: 'child-1', nickname: 'Mia' },
  { id: 'child-2', nickname: 'Leo' },
] as ChildProfile[];

function pathOf(id: string, title: string, childIds: string[]): LearningPath {
  return {
    id,
    title,
    childIds,
    lessonIds: ['lang-letters-01', 'math-count-01'],
    updatedAt: '2026-12-20T10:00:00Z',
  };
}
const WEEKEND = pathOf('path-1', 'Weekend', ['child-1']);
const HOLIDAY = pathOf('path-2', 'Holiday', []);

function renderScreen() {
  const router = createMemoryRouter([
    { path: '/', element: <PathsScreen children={CHILDREN} onUnsavedChange={vi.fn()} /> },
  ]);
  render(<RouterProvider router={router} />);
}

const cardOf = async (title: string) =>
  within((await screen.findByRole('heading', { name: title })).closest('li')!);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listPaths).mockResolvedValue({ ok: true, data: [WEEKEND, HOLIDAY] });
  vi.mocked(givePath).mockResolvedValue({ ok: true, data: undefined });
  vi.mocked(deletePath).mockResolvedValue({ ok: true, data: undefined });
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(buildCatalog())),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe('PathsScreen', () => {
  it('starts empty, with a way to make the first path', async () => {
    vi.mocked(listPaths).mockResolvedValue({ ok: true, data: [] });
    renderScreen();
    expect(await screen.findByText('No paths yet.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'New path' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'New path' }));
    expect(screen.getByRole('heading', { name: 'In this path' })).toBeInTheDocument();
  });

  it('can try again after a load error', async () => {
    vi.mocked(listPaths).mockResolvedValueOnce({
      ok: false,
      status: 0,
      errorKey: 'account.errors.network',
    });
    renderScreen();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByRole('heading', { name: 'Weekend' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('gives a path to a child who has none', async () => {
    renderScreen();
    const card = await cardOf('Holiday');
    await userEvent.click(card.getByRole('switch', { name: 'Leo' }));
    expect(givePath).toHaveBeenCalledWith('child-2', 'path-2');
    await waitFor(() => expect(listPaths).toHaveBeenCalledTimes(2));
  });

  it('says which path is replaced before it gives another', async () => {
    renderScreen();
    const card = await cardOf('Holiday');
    await userEvent.click(card.getByRole('switch', { name: 'Mia' }));
    expect(card.getByRole('alert')).toHaveTextContent('Mia now has “Weekend”');
    expect(givePath).not.toHaveBeenCalled();
    await userEvent.click(card.getByRole('button', { name: 'Save' }));
    expect(givePath).toHaveBeenCalledWith('child-1', 'path-2');
  });

  it('takes a path away', async () => {
    renderScreen();
    const mia = (await cardOf('Weekend')).getByRole('switch', { name: 'Mia' });
    expect(mia).toBeChecked();
    await userEvent.click(mia);
    expect(givePath).toHaveBeenCalledWith('child-1', null);
  });

  it('shows an error when giving fails, and keeps the paths', async () => {
    vi.mocked(givePath).mockResolvedValue({
      ok: false,
      status: 500,
      errorKey: 'paths.errors.save',
    });
    renderScreen();
    await userEvent.click((await cardOf('Holiday')).getByRole('switch', { name: 'Leo' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't save the path");
    expect(screen.getByRole('heading', { name: 'Holiday' })).toBeInTheDocument();
  });

  it('deletes only after the question', async () => {
    renderScreen();
    const card = await cardOf('Weekend');
    await userEvent.click(card.getByRole('button', { name: 'Delete: Weekend' }));
    expect(card.getByRole('alert')).toHaveTextContent('Your child keeps all stars.');
    expect(deletePath).not.toHaveBeenCalled();
    await userEvent.click(card.getByRole('button', { name: 'Yes, delete' }));
    expect(deletePath).toHaveBeenCalledWith(WEEKEND);
  });
});
