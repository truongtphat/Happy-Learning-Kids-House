import 'fake-indexeddb/auto';

import Dexie from 'dexie';
import { expect, it } from 'vitest';

import { ProgressDatabase } from './db';

it('a database from before the Art corner keeps its progress', async () => {
  const old = new Dexie('dreamylearn');
  old.version(1).stores({
    progressEvents: 'id, childId, occurredAt',
    lessonProgress: '[childId+lessonId], childId',
  });
  old.version(2).stores({ settings: 'key' });
  await old.table('lessonProgress').put({ childId: 'mia', lessonId: 'l1', bestStars: 3 });
  await old.table('settings').put({ key: 'activeChildId', value: 'mia' });
  old.close();

  const db = new ProgressDatabase();

  expect(await db.lessonProgress.get(['mia', 'l1'])).toMatchObject({ bestStars: 3 });
  expect((await db.settings.get('activeChildId'))?.value).toBe('mia');
  expect(await db.drawings.count()).toBe(0);
  db.close();
});
