import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDrawingSaver, type DrawingStart } from './drawing-saver';
import type { Drawing } from './drawing-types';
import { saveDrawing } from './drawings-store';

vi.mock('./drawings-store', () => ({ saveDrawing: vi.fn(async () => 'saved') }));

const PAINT = new Blob(['paint']);
const START: DrawingStart = { id: 'd1', childId: 'mia', pictureId: null, name: null, lines: null };
const STORED: Drawing = {
  ...START,
  thumbnail: PAINT,
  createdAt: '2026-12-19T10:00:00.000Z',
  updatedAt: '2026-12-19T10:00:00.000Z',
  lastWorkedOn: '2026-12-19',
};

function setUp(drawing: Drawing | DrawingStart = START) {
  const changed: number[] = [];
  const readTile = vi.fn(async (): Promise<Blob | null> => PAINT);
  const onWorkedOn = vi.fn();
  const onNotSaved = vi.fn();
  const saver = createDrawingSaver({
    engine: { takeChangedTiles: () => changed.splice(0), readTile },
    drawing,
    makeThumbnail: async () => PAINT,
    onWorkedOn,
    onNotSaved,
  });
  const draw = (...tiles: number[]): void => {
    changed.push(...tiles);
    saver.noteChange();
  };
  return { saver, draw, readTile, onWorkedOn, onNotSaved };
}

const savedTiles = (call: number) =>
  vi.mocked(saveDrawing).mock.calls[call]?.[1].map(({ index }) => index);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 20, 10) });
  vi.mocked(saveDrawing).mockClear();
});
afterEach(() => vi.useRealTimers());

describe('drawing saver', () => {
  it('saves two seconds after the last stroke', async () => {
    const { draw } = setUp();
    draw(1);
    await vi.advanceTimersByTimeAsync(1_500);
    draw(2);
    await vi.advanceTimersByTimeAsync(1_900);
    expect(saveDrawing).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(saveDrawing).toHaveBeenCalledOnce();
    expect(savedTiles(0)).toEqual([1, 2]);
    expect(vi.mocked(saveDrawing).mock.calls[0]?.[2]).toBe(true);
  });

  it('saves nothing without a stroke', async () => {
    const { saver } = setUp();
    saver.noteChange();
    await saver.saveNow();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(saveDrawing).not.toHaveBeenCalled();
  });

  it('leaves no empty drawing when the first stroke was undone', async () => {
    const { saver, draw, readTile } = setUp();
    readTile.mockResolvedValue(null);
    draw(1);
    await saver.saveNow();
    expect(saveDrawing).not.toHaveBeenCalled();
  });

  it('saves strokes made during a save next', async () => {
    const { saver, draw } = setUp();
    vi.mocked(saveDrawing).mockImplementationOnce(async () => {
      draw(7);
      return 'saved';
    });
    draw(1);
    await saver.saveNow();
    expect([savedTiles(0), savedTiles(1)]).toEqual([[1], [7]]);
    expect(vi.mocked(saveDrawing).mock.calls[1]?.[2]).toBe(false);
  });

  it('waits for a running save before the last one', async () => {
    const { saver, draw } = setUp();
    let finish: (outcome: 'saved') => void = () => undefined;
    vi.mocked(saveDrawing).mockImplementationOnce(
      () => new Promise((resolve) => (finish = resolve)),
    );
    draw(1);
    await vi.advanceTimersByTimeAsync(2_000);
    draw(2);
    const last = saver.saveNow();
    finish('saved');
    await last;
    expect(savedTiles(1)).toEqual([2]);
  });

  it('counts a drawing once a day', async () => {
    const { saver, draw, onWorkedOn } = setUp(STORED);
    for (const tile of [1, 2]) {
      draw(tile);
      await saver.saveNow();
    }
    expect(onWorkedOn).toHaveBeenCalledExactlyOnceWith('mia');

    const today = setUp({ ...STORED, lastWorkedOn: '2026-12-20' });
    today.draw(1);
    await today.saver.saveNow();
    expect(today.onWorkedOn).not.toHaveBeenCalled();
  });

  it.each([
    ['full folder', async () => 'full' as const],
    ['full storage', async () => Promise.reject(new Error('QuotaExceededError'))],
  ])('says once that it cannot save: %s', async (_name, save) => {
    const { saver, draw, onNotSaved, onWorkedOn } = setUp();
    vi.mocked(saveDrawing).mockImplementationOnce(save).mockImplementationOnce(save);
    draw(1);
    await saver.saveNow();
    draw(2);
    await saver.saveNow();
    expect(onNotSaved).toHaveBeenCalledOnce();
    expect(onWorkedOn).not.toHaveBeenCalled();

    // There is room again: what could not be saved is saved, too.
    draw(3);
    await saver.saveNow();
    expect(savedTiles(2)).toEqual([1, 2, 3]);
  });
});
