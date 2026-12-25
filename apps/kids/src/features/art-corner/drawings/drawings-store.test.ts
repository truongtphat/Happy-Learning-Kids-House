import 'fake-indexeddb/auto';

import { Blob } from 'node:buffer';

import { beforeEach, describe, expect, it } from 'vitest';

import { setActiveChildId } from '../../progress/active-child';
import { progressDatabase as db } from '../../progress/db';
import type { Drawing } from './drawing-types';
import {
  getDrawing,
  listDrawings,
  loadTiles,
  MAX_DRAWINGS,
  saveDrawing,
  throwAway,
} from './drawings-store';

// The browser's Blob of the test environment cannot be stored, the one of Node can.
const image = (text: string) => new Blob([text]) as unknown as globalThis.Blob;
const textOf = async (blob: globalThis.Blob | null | undefined) =>
  blob ? await blob.text() : null;

function drawing(id: string, change: Partial<Drawing> = {}): Drawing {
  return {
    id,
    childId: 'mia',
    pictureId: 'fish',
    name: { en: 'Under the sea', vi: 'Dưới biển' },
    lines: image('lines'),
    thumbnail: image(`small ${id}`),
    createdAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
    lastWorkedOn: '2026-12-20',
    ...change,
  };
}

beforeEach(async () => {
  await Promise.all([db.drawings.clear(), db.drawingTiles.clear(), db.settings.clear()]);
  await setActiveChildId('mia');
});

describe('drawings store', () => {
  it('gives back what was saved, and writes only changed parts', async () => {
    await saveDrawing(
      drawing('d1'),
      [
        { index: 0, image: image('red') },
        { index: 5, image: image('blue') },
      ],
      true,
    );
    await saveDrawing(
      drawing('d1'),
      [
        { index: 5, image: null },
        { index: 6, image: image('green') },
      ],
      false,
    );

    const tiles = await Promise.all((await loadTiles('d1')).map(textOf));
    expect(tiles).toHaveLength(16);
    expect(tiles.filter(Boolean)).toEqual(['red', 'green']);
    expect(await db.drawingTiles.count()).toBe(2);
    expect(await textOf((await getDrawing('mia', 'd1'))?.lines)).toBe('lines');
  });

  it('lists the newest first, and never those of another child', async () => {
    await saveDrawing(drawing('old'), [], true);
    await saveDrawing(drawing('new', { updatedAt: '2026-12-21T10:00:00.000Z' }), [], true);
    await setActiveChildId('leo');
    await saveDrawing(drawing('leos', { childId: 'leo' }), [], true);

    expect((await listDrawings('mia')).map(({ id }) => id)).toEqual(['new', 'old']);
    expect((await listDrawings('leo')).map(({ id }) => id)).toEqual(['leos']);
    expect(await getDrawing('leo', 'new')).toBeUndefined();
  });

  it('refuses the 31st drawing, but goes on with a started one', async () => {
    for (let count = 0; count < MAX_DRAWINGS; count += 1) {
      expect(await saveDrawing(drawing(`d${count}`), [], true)).toBe('saved');
    }
    expect(await saveDrawing(drawing('one more'), [], true)).toBe('full');
    expect(await saveDrawing(drawing('d3'), [], false)).toBe('saved');
    expect(await listDrawings('mia')).toHaveLength(MAX_DRAWINGS);
  });

  it('never brings a removed drawing back', async () => {
    await saveDrawing(drawing('d1'), [{ index: 0, image: image('red') }], true);
    await throwAway('d1');
    expect(await saveDrawing(drawing('d1'), [], false)).toBe('gone');

    await setActiveChildId('leo');
    expect(await saveDrawing(drawing('d2'), [], true)).toBe('gone');
    expect([await db.drawings.count(), await db.drawingTiles.count()]).toEqual([0, 0]);
  });
});
