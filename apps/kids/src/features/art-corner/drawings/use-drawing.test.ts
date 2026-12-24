import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { createDrawingEngine } from '../engine/drawing-engine';
import type { DrawingStart } from './drawing-saver';
import type { Drawing } from './drawing-types';
import { loadTiles, saveDrawing } from './drawings-store';
import { useDrawing } from './use-drawing';

const PAINT = new Blob(['paint']);
const START: DrawingStart = { id: 'd1', childId: 'mia', pictureId: null, name: null, lines: null };
const STORED: Drawing = {
  ...START,
  thumbnail: PAINT,
  createdAt: '',
  updatedAt: '',
  lastWorkedOn: '',
};

const engine = {
  setCrayon: vi.fn(),
  undo: vi.fn(),
  redo: vi.fn(),
  zoomBy: vi.fn(),
  whenIdle: vi.fn(),
  takeChangedTiles: vi.fn(() => [] as number[]),
  readTile: vi.fn(async () => PAINT),
  load: vi.fn(async () => undefined),
  destroy: vi.fn(),
};

vi.mock('../engine/drawing-engine', () => ({ createDrawingEngine: vi.fn(() => engine) }));
vi.mock('../engine/thumbnail', () => ({ drawThumbnail: vi.fn(async () => PAINT) }));
vi.mock('../../daily-play', () => ({ countDrawing: vi.fn() }));
vi.mock('./drawings-store', () => ({
  loadTiles: vi.fn(async () => []),
  saveDrawing: vi.fn(async () => 'saved'),
}));

const desk = {
  paper: { current: document.createElement('div') },
  canvas: { current: document.createElement('canvas') },
  lines: { current: null },
};

function open(drawing: Drawing | DrawingStart = START) {
  const onNotSaved = vi.fn();
  return renderHook(() => useDrawing(desk, drawing, onNotSaved));
}

/** As the engine tells it after a stroke. */
function draw(...tiles: number[]): void {
  engine.takeChangedTiles.mockReturnValueOnce(tiles);
  const onChange = vi.mocked(createDrawingEngine).mock.lastCall![2];
  act(() => onChange({ canUndo: true, canRedo: false, zoom: 1 }));
}

beforeEach(() => vi.clearAllMocks());

it('saves the last strokes when the child leaves, and only then lets the paper go', async () => {
  const { result, unmount } = open();
  await waitFor(() => expect(result.current.engine).toBe(engine));
  draw(3);
  expect(result.current.tools.canUndo).toBe(true);
  vi.mocked(saveDrawing).mockImplementationOnce(async () => {
    expect(engine.destroy).not.toHaveBeenCalled();
    return 'saved';
  });

  unmount();

  await waitFor(() => expect(engine.destroy).toHaveBeenCalledOnce());
  expect(saveDrawing).toHaveBeenCalledOnce();
});

it('saves when the page is hidden', async () => {
  const { result } = open();
  await waitFor(() => expect(result.current.engine).toBe(engine));
  draw(3);
  const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  document.dispatchEvent(new Event('visibilitychange'));
  await waitFor(() => expect(saveDrawing).toHaveBeenCalledOnce());
  visibility.mockRestore();
});

it('stores nothing for a child who only looked', async () => {
  const { result, unmount } = open();
  await waitFor(() => expect(result.current.engine).toBe(engine));
  unmount();
  await waitFor(() => expect(engine.destroy).toHaveBeenCalledOnce());
  expect(saveDrawing).not.toHaveBeenCalled();
});

it('gives no empty paper for a drawing that cannot be read', async () => {
  vi.mocked(loadTiles).mockRejectedValueOnce(new Error('broken'));
  const { result } = open(STORED);
  await waitFor(() => expect(result.current.hasFailed).toBe(true));
  expect(result.current.engine).toBeNull();
});

it('keeps nothing in a preview', async () => {
  const { result, unmount } = renderHook(() => useDrawing(desk, START, vi.fn(), false));
  await waitFor(() => expect(result.current.engine).not.toBeNull());
  draw(1, 2);
  await result.current.save();
  unmount();
  expect(saveDrawing).not.toHaveBeenCalled();
  await waitFor(() => expect(engine.destroy).toHaveBeenCalled());
});
