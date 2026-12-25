import { toLocalDate } from '../../../shared/date/local-date';
import type { DrawingEngine } from '../engine/drawing-engine';
import type { TileIndex } from '../engine/tiles';
import type { Drawing } from './drawing-types';
import { type ChangedTile, saveDrawing } from './drawings-store';

const SAVE_AFTER_MS = 2_000;

export type DrawingStart = Pick<Drawing, 'id' | 'childId' | 'pictureId' | 'name' | 'lines'>;

export type DrawingSaverOptions = {
  engine: Pick<DrawingEngine, 'takeChangedTiles' | 'readTile'>;
  /** A stored drawing, or what a new one begins with. */
  drawing: Drawing | DrawingStart;
  makeThumbnail: () => Promise<Blob>;
  /** The first save of this drawing today. */
  onWorkedOn: (childId: string) => void;
  /** Called once: the child goes on drawing, but nothing can be kept. */
  onNotSaved: () => void;
};

export interface DrawingSaver {
  /** Call it after every stroke, undo and redo. */
  noteChange(): void;
  /** Saves what is left now. Never fails. */
  saveNow(): Promise<void>;
  stop(): void;
}

/** Saves by itself, one save at a time. Strokes made during a save go into the next one. */
export function createDrawingSaver(options: DrawingSaverOptions): DrawingSaver {
  const { engine, makeThumbnail, onWorkedOn, onNotSaved } = options;
  const unsaved = new Set<TileIndex>();
  let stored = 'createdAt' in options.drawing ? options.drawing : undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | undefined;
  let hasWarned = false;

  const collect = (): boolean => {
    engine.takeChangedTiles().forEach((index) => unsaved.add(index));
    return unsaved.size > 0;
  };

  const readTiles = async (indexes: readonly TileIndex[]): Promise<ChangedTile[]> => {
    const tiles: ChangedTile[] = [];
    // One after the other, so drawing on stays smooth.
    for (const index of indexes) tiles.push({ index, image: await engine.readTile(index) });
    return tiles;
  };

  const saveOnce = async (indexes: readonly TileIndex[]): Promise<boolean> => {
    const tiles = await readTiles(indexes);
    // A first stroke that was undone leaves no empty drawing.
    if (!stored && tiles.every(({ image }) => image === null)) return true;
    const now = new Date();
    const today = toLocalDate(now);
    const next: Drawing = {
      ...options.drawing,
      createdAt: stored?.createdAt ?? now.toISOString(),
      updatedAt: now.toISOString(),
      lastWorkedOn: today,
      thumbnail: await makeThumbnail(),
    };
    const outcome = await saveDrawing(next, tiles, !stored);
    if (outcome === 'gone') return true;
    if (outcome === 'full') return false;
    if (!stored) keepStorage();
    if (stored?.lastWorkedOn !== today) onWorkedOn(next.childId);
    stored = next;
    return true;
  };

  const saveAll = async (): Promise<void> => {
    while (collect()) {
      const indexes = [...unsaved];
      unsaved.clear();
      const isSaved = await saveOnce(indexes).catch(() => false);
      if (isSaved) continue;
      // Tried again after the next stroke, not in a loop.
      indexes.forEach((index) => unsaved.add(index));
      if (!hasWarned) onNotSaved();
      hasWarned = true;
      return;
    }
  };

  const saveNow = (): Promise<void> => {
    clearTimeout(timer);
    running ??= saveAll().finally(() => {
      running = undefined;
    });
    return running;
  };

  return {
    noteChange() {
      if (!collect()) return;
      clearTimeout(timer);
      timer = setTimeout(() => void saveNow(), SAVE_AFTER_MS);
    },
    async saveNow() {
      // A running save may be past its last look at the paper.
      await running;
      await saveNow();
    },
    stop: () => clearTimeout(timer),
  };
}

/** Asks the browser not to clear drawings when space gets short. */
function keepStorage(): void {
  void navigator.storage?.persist?.().catch(() => false);
}
