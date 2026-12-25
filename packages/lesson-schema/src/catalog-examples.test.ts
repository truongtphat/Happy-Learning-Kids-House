import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { sceneForLesson } from './scene-for-lesson';
import { validateCatalog } from './validate';

// CatalogMapperTests.cs proves that the API writes exactly this file.
const FILE = join(import.meta.dirname, 'testing', 'catalogs', 'from-the-api.json');

describe('the catalog the API writes', () => {
  it('is accepted, and each lesson finds its scene', () => {
    const catalog = validateCatalog(JSON.parse(readFileSync(FILE, 'utf8')));

    if (!catalog.ok) throw new Error('the catalog is refused');
    expect(sceneForLesson(catalog.value, 'own-scene')).toEqual({ sceneId: 'farm', version: 2 });
    expect(sceneForLesson(catalog.value, 'island-scene')).toEqual({
      sceneId: 'forest',
      version: 5,
    });
  });
});
