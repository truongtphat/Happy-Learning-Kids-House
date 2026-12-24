import Dexie, { type EntityTable } from 'dexie';

import type { Drawing, DrawingTile } from '../art-corner/drawings/drawing-types';
import type { LessonProgress, ProgressEvent, SettingEntry } from './progress-types';

export class ProgressDatabase extends Dexie {
  progressEvents!: EntityTable<ProgressEvent, 'id'>;
  lessonProgress!: Dexie.Table<LessonProgress, [string, string]>;
  settings!: EntityTable<SettingEntry, 'key'>;
  drawings!: EntityTable<Drawing, 'id'>;
  drawingTiles!: Dexie.Table<DrawingTile, [string, number]>;

  constructor() {
    super('dreamylearn');
    this.version(1).stores({
      progressEvents: 'id, childId, occurredAt',
      lessonProgress: '[childId+lessonId], childId',
    });
    this.version(2).stores({
      settings: 'key',
    });
    this.version(3).stores({
      drawings: 'id, [childId+updatedAt]',
      drawingTiles: '[drawingId+index], drawingId',
    });
  }
}

export const progressDatabase = new ProgressDatabase();
