import { describe, expect, it } from 'vitest';

import type { Catalog } from './catalog';
import type { SceneRef } from './scene';
import { sceneForLesson } from './scene-for-lesson';
import { buildCatalog } from './testing/build-catalog';

const forest: SceneRef = { sceneId: 'forest', version: 1 };
const farm: SceneRef = { sceneId: 'farm', version: 2 };

function catalogWithScenes(): Catalog {
  const catalog = buildCatalog();
  const language = catalog.islands[0]!;
  language.scene = forest;
  language.levels[0]!.lessons[1]!.scene = farm;
  return catalog;
}

describe('sceneForLesson', () => {
  it("prefers the lesson's scene", () => {
    expect(sceneForLesson(catalogWithScenes(), 'lang-letters-02')).toEqual(farm);
  });

  it("falls back to the island's scene", () => {
    expect(sceneForLesson(catalogWithScenes(), 'lang-letters-01')).toEqual(forest);
  });

  it('is undefined without a scene or for an unknown lesson', () => {
    expect(sceneForLesson(catalogWithScenes(), 'math-count-01')).toBeUndefined();
    expect(sceneForLesson(catalogWithScenes(), 'no-such-lesson')).toBeUndefined();
  });
});
