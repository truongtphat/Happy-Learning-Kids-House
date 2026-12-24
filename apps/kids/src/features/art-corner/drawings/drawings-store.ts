import { readActiveChildId } from '../../progress/active-child';
import type { ProgressDatabase } from '../../progress/db';
import { TILE_COUNT, type TileIndex } from '../engine/tiles';
import type { Drawing } from './drawing-types';

export const MAX_DRAWINGS = 30;

export type ChangedTile = { index: TileIndex; image: Blob | null };
export type SaveOutcome = 'saved' | 'full' | 'gone';

// Dexie is loaded on first use so it stays out of the initial bundle.
async function database() {
  const { progressDatabase } = await import('../../progress/db');
  return progressDatabase;
}

/** Newest first. Reads no paint. */
export async function listDrawings(childId: string): Promise<Drawing[]> {
  const db = await database();
  const drawings = db.drawings.where('[childId+updatedAt]').between([childId], [childId, []]);
  return drawings.reverse().toArray();
}

/** `undefined` also for a drawing of another child on this device. */
export async function getDrawing(childId: string, id: string): Promise<Drawing | undefined> {
  const drawing = await (await database()).drawings.get(id);
  return drawing?.childId === childId ? drawing : undefined;
}

export async function loadTiles(drawingId: string): Promise<(Blob | null)[]> {
  const rows = await (await database()).drawingTiles.where({ drawingId }).toArray();
  return Array.from(
    { length: TILE_COUNT },
    (_, index) => rows.find((row) => row.index === index)?.image ?? null,
  );
}

/** All or nothing: a tablet switched off in the middle keeps the last complete state. */
export async function saveDrawing(
  drawing: Drawing,
  tiles: readonly ChangedTile[],
  isNew: boolean,
): Promise<SaveOutcome> {
  const db = await database();
  return db.transaction('rw', db.drawings, db.drawingTiles, db.settings, async () => {
    // Only calls to `db` may be awaited in here: the browser ends the transaction otherwise.
    // Thrown away or signed out in the meantime: saving must not bring it back.
    if ((await readActiveChildId(db)) !== drawing.childId) return 'gone';
    if (!isNew && !(await db.drawings.get(drawing.id))) return 'gone';
    if (isNew && (await countOf(db, drawing.childId)) >= MAX_DRAWINGS) return 'full';

    await db.drawings.put(drawing);
    for (const { index, image } of tiles) {
      if (image) await db.drawingTiles.put({ drawingId: drawing.id, index, image });
      else await db.drawingTiles.delete([drawing.id, index]);
    }
    return 'saved';
  });
}

export async function throwAway(id: string): Promise<void> {
  const db = await database();
  await db.transaction('rw', db.drawings, db.drawingTiles, async () => {
    await db.drawings.delete(id);
    await db.drawingTiles.where({ drawingId: id }).delete();
  });
}

function countOf(db: ProgressDatabase, childId: string): PromiseLike<number> {
  return db.drawings.where('[childId+updatedAt]').between([childId], [childId, []]).count();
}
