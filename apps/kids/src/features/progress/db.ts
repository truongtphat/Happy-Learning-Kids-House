import Dexie, { type EntityTable } from 'dexie';

import type { LessonProgress, ProgressEvent, SettingEntry } from './progress-types';

export class ProgressDatabase extends Dexie {
  progressEvents!: EntityTable<ProgressEvent, 'id'>;
  lessonProgress!: Dexie.Table<LessonProgress, [string, string]>;
  settings!: EntityTable<SettingEntry, 'key'>;

  constructor() {
    super('dreamylearn');
    this.version(1).stores({
      progressEvents: 'id, childId, occurredAt',
      lessonProgress: '[childId+lessonId], childId',
    });
    this.version(2).stores({
      settings: 'key',
    });
  }
}

export const progressDatabase = new ProgressDatabase();
