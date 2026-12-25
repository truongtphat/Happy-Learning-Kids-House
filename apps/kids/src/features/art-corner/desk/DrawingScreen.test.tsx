import '../../../shared/i18n/i18n';

import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadArtCorner } from '../../packs';
import { getDrawing } from '../drawings/drawings-store';
import { useDrawing } from '../drawings/use-drawing';
import { ART_CORNER, buildDrawing } from '../testing';
import { DrawingScreen } from './DrawingScreen';

const engine = {
  setCrayon: vi.fn(),
  undo: vi.fn(),
  redo: vi.fn(),
  zoomBy: vi.fn(),
  whenIdle: vi.fn(async () => undefined),
};
const save = vi.fn(async () => undefined);
const desk = { engine, hasFailed: false, tools: { canUndo: false, canRedo: false, zoom: 1 }, save };

vi.mock('../../access', () => ({
  useAccessGuard: () => 'open',
  getAccessState: vi.fn(async () => 'open'),
}));
vi.mock('../../time-limit', () => ({
  useTimeUpRedirect: vi.fn(),
  isTimeUpNow: vi.fn(async () => false),
}));
vi.mock('../../packs', async (original) => ({
  ...(await original<typeof import('../../packs')>()),
  loadArtCorner: vi.fn(),
  loadPictureLines: vi.fn(async () => new Blob(['lines'])),
}));
vi.mock('../../progress/active-child', () => ({ getActiveChildId: async () => 'mia' }));
vi.mock('../drawings/drawings-store', () => ({ getDrawing: vi.fn() }));
vi.mock('../drawings/use-drawing', () => ({ useDrawing: vi.fn() }));

function open(address = '/draw/new/fish/drawing-1') {
  const router = createMemoryRouter(
    [
      { path: '/draw', element: <p>gallery</p> },
      { path: '/draw/new/:pictureId/:drawingId', element: <DrawingScreen /> },
      { path: '/draw/:drawingId', element: <DrawingScreen /> },
    ],
    { initialEntries: [address] },
  );
  render(<RouterProvider router={router} />);
}

const press = async (name: string) => userEvent.click(await screen.findByRole('button', { name }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal(
    'URL',
    Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: vi.fn() }),
  );
  vi.mocked(loadArtCorner).mockResolvedValue(ART_CORNER);
  vi.mocked(getDrawing).mockResolvedValue(undefined);
  vi.mocked(useDrawing).mockReturnValue(desk as unknown as ReturnType<typeof useDrawing>);
});

describe('DrawingScreen', () => {
  it('has a name for every tool, and nothing to undo at the start', async () => {
    open();
    expect(await screen.findByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Do again' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Smaller' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Bigger' })).toBeEnabled();
    expect(screen.getByRole('img', { name: 'Paper: Fish' })).toBeInTheDocument();
    for (const button of screen.getAllByRole('button')) expect(button).toHaveAccessibleName();
  });

  it('puts the eraser away when a crayon is taken', async () => {
    open();
    await press('Eraser');
    expect(screen.getByRole('button', { name: 'Eraser' })).toHaveAttribute('aria-pressed', 'true');
    expect(engine.setCrayon).toHaveBeenLastCalledWith(expect.objectContaining({ erasing: true }));
    for (const crayon of screen.getAllByRole('radio')) expect(crayon).not.toBeChecked();

    await userEvent.click(screen.getByRole('radio', { name: 'blue' }));

    expect(engine.setCrayon).toHaveBeenLastCalledWith({
      color: '#2f62ae',
      size: 24,
      erasing: false,
    });
  });

  it('keeps the crayon while the child looks into another box', async () => {
    open();
    await userEvent.click(await screen.findByRole('radio', { name: 'red' }));
    await press('Soft');
    expect(screen.getByRole('radio', { name: 'cream' })).not.toBeChecked();
    expect(engine.setCrayon).toHaveBeenLastCalledWith(
      expect.objectContaining({ color: '#d8433b' }),
    );
  });

  it('saves before going back', async () => {
    open();
    await screen.findByRole('button', { name: 'Undo' });
    await press('Back');
    expect(await screen.findByText('gallery')).toBeInTheDocument();
    expect(save).toHaveBeenCalled();
  });

  it('opens a started drawing whose picture was removed', async () => {
    const drawing = buildDrawing({ pictureId: 'gone', name: { en: 'Old cat', vi: 'Mèo' } });
    vi.mocked(getDrawing).mockResolvedValue(drawing);
    open('/draw/drawing-1');
    expect(await screen.findByRole('img', { name: 'Paper: Old cat' })).toBeInTheDocument();
    expect(vi.mocked(useDrawing).mock.lastCall![1]).toBe(drawing);
  });

  it('says calmly that nothing can be kept here', async () => {
    open();
    await screen.findByRole('button', { name: 'Undo' });
    act(() => vi.mocked(useDrawing).mock.lastCall![2]());
    expect(screen.getByText(/can't be saved here/)).toBeInTheDocument();
  });

  it('offers a way back when the pictures cannot be loaded', async () => {
    vi.mocked(loadArtCorner).mockRejectedValueOnce(new Error('offline'));
    open();
    await press('Try again');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument());
  });
});
